import React from "react";
import { useNavigate } from "react-router-dom";
import { useUI } from "../context/UIContext";

const Privacy: React.FC = () => {
  const navigate = useNavigate();
  const { locale } = useUI();

  const sections = [
    {
      title: locale === "ar" ? "المقدمة" : "Introduction",
      content: locale === "ar"
        ? "نحن في ديليفر هيرو نلتزم بحماية خصوصية مستخدمينا. توضح سياسة الخصوصية هذه كيفية جمع واستخدام وحماية المعلومات الشخصية التي تقدمها عند استخدام تطبيقنا."
        : "At Deliver Hero, we are committed to protecting your privacy. This privacy policy explains how we collect, use, and protect the personal information you provide when using our application.",
    },
    {
      title: locale === "ar" ? "المعلومات التي نجمعها" : "Information We Collect",
      content: locale === "ar"
        ? "نجمع المعلومات التالية: الاسم الكامل، رقم الهاتف، البريد الإلكتروني، بيانات المركبة (النوع، الماركة، رقم اللوحة)، قراءات عداد المسافة، سجل الورديات والرحلات، ومعلومات الموقع عند استخدام التطبيق أثناء الورديات."
        : "We collect the following information: full name, phone number, email address, vehicle data (type, brand, plate number), odometer readings, shift and trip history, and location information when using the app during shifts.",
    },
    {
      title: locale === "ar" ? "كيف نستخدم معلوماتك" : "How We Use Your Information",
      content: locale === "ar"
        ? "نستخدم معلوماتك لتقديم وتحسين خدمات إدارة الورديات، تتبع الأرباح والمصروفات، تحليل أداء المركبة، التواصل معك بخصوص الدعم الفني، وتحسين تجربة المستخدم بشكل عام."
        : "We use your information to provide and improve shift management services, track earnings and expenses, analyze vehicle performance, communicate with you regarding technical support, and improve the overall user experience.",
    },
    {
      title: locale === "ar" ? "حماية البيانات" : "Data Protection",
      content: locale === "ar"
        ? "نستخدم إجراءات أمنية مناسبة لحماية معلوماتك من الوصول غير المصرح به أو التعديل أو الكشف أو الإتلاف. جميع البيانات مخزنة محلياً على جهازك حالياً، وسيتم تشفيرها عند الانتقال إلى الخوادم السحابية."
        : "We use appropriate security measures to protect your information from unauthorized access, alteration, disclosure, or destruction. All data is currently stored locally on your device and will be encrypted when migrating to cloud servers.",
    },
    {
      title: locale === "ar" ? "حقوق المستخدم" : "User Rights",
      content: locale === "ar"
        ? "لديك الحق في الوصول إلى بياناتك الشخصية وتصحيحها وحذفها في أي وقت. يمكنك إدارة معلوماتك من خلال صفحة الإعدادات في التطبيق. لحذف حسابك بالكامل، يرجى التواصل مع فريق الدعم الفني."
        : "You have the right to access, correct, and delete your personal data at any time. You can manage your information through the settings page in the app. To delete your account entirely, please contact the support team.",
    },
    {
      title: locale === "ar" ? "الاتصال بنا" : "Contact Us",
      content: locale === "ar"
        ? "إذا كانت لديك أي استفسارات حول سياسة الخصوصية هذه، يرجى التواصل معنا عبر قسم الدعم الفني في التطبيق أو عبر البريد الإلكتروني: privacy@deliveryhero.app"
        : "If you have any questions about this privacy policy, please contact us through the support section in the app or via email: privacy@deliveryhero.app",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-4" dir="rtl">
      <div className="flex items-center gap-3 mb-6 pt-4">
        <button type="button" onClick={() => navigate(-1)} className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center active:scale-95 shadow-sm cursor-pointer">
          <span className="material-symbols-outlined text-xl text-slate-600 dark:text-slate-300">arrow_forward</span>
        </button>
        <h1 className="text-lg font-bold text-slate-800 dark:text-white">{locale === "ar" ? "سياسة الخصوصية" : "Privacy Policy"}</h1>
      </div>

      <div className="space-y-4">
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700">
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {locale === "ar" ? "آخر تحديث: مايو 2026" : "Last updated: May 2026"}
          </p>
        </div>

        {sections.map((section, i) => (
          <div key={i} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700">
            <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-3">{section.title}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{section.content}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 text-center pb-8">
        <p className="text-[10px] text-slate-400">{locale === "ar" ? "© 2026 ديليفر هيرو. جميع الحقوق محفوظة." : "© 2026 Deliver Hero. All rights reserved."}</p>
      </div>
    </div>
  );
};

export default Privacy;
