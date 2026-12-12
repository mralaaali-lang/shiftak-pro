import React from "react";
import { useNavigate } from "react-router-dom";
import { useUI } from "../context/UIContext";

const Terms: React.FC = () => {
  const navigate = useNavigate();
  const { locale } = useUI();

  const sections = [
    {
      title: locale === "ar" ? "قبول الشروط" : "Acceptance of Terms",
      content: locale === "ar"
        ? "باستخدامك لتطبيق ديليفر هيرو، فإنك توافق على الالتزام بهذه الشروط والأحكام. إذا كنت لا توافق على أي جزء من هذه الشروط، يجب عليك التوقف عن استخدام التطبيق فوراً."
        : "By using the Deliver Hero application, you agree to comply with these terms and conditions. If you do not agree with any part of these terms, you must stop using the application immediately.",
    },
    {
      title: locale === "ar" ? "وصف الخدمة" : "Service Description",
      content: locale === "ar"
        ? "ديليفر هيرو هو تطبيق مساعدك الذكي لإدارة التوصيلات الذي يساعد السائقين على تتبع أرباحهم، تسجيل الرحلات، إدارة صيانة المركبة، وتحليل الأداء المالي. الخدمة متاحة حالياً كنسخة تجريبية محلية."
        : "Deliver Hero is a smart assistant for managing deliveries that helps drivers track their earnings, record trips, manage vehicle maintenance, and analyze financial performance. The service is currently available as a local demo version.",
    },
    {
      title: locale === "ar" ? "مسؤولية المستخدم" : "User Responsibility",
      content: locale === "ar"
        ? "أنت مسؤول عن دقة المعلومات التي تدخلها في التطبيق. يجب عليك الحفاظ على سرية بيانات حسابك. ديليفر هيرو غير مسؤول عن أي خسائر مالية ناتجة عن استخدام غير صحيح للتطبيق."
        : "You are responsible for the accuracy of the information you enter in the application. You must maintain the confidentiality of your account data. Deliver Hero is not responsible for any financial losses resulting from improper use of the application.",
    },
    {
      title: locale === "ar" ? "الملكية الفكرية" : "Intellectual Property",
      content: locale === "ar"
        ? "جميع الحقوق الملكية الفكرية للتطبيق بما في ذلك التصميم، الكود، العلامة التجارية، والمحتوى هي ملك لشركة ديليفر هيرو. لا يسمح بنسخ أو توزيع أو تعديل أي جزء من التطبيق دون إذن كتابي."
        : "All intellectual property rights of the application including design, code, trademark, and content are owned by Deliver Hero. Copying, distributing, or modifying any part of the application without written permission is prohibited.",
    },
    {
      title: locale === "ar" ? "النسخة التجريبية" : "Demo Version",
      content: locale === "ar"
        ? "هذه النسخة التجريبية تعمل بالكامل محلياً على جهازك. جميع البيانات مخزنة في التخزين المحلي للمتصفح. لا نضمن استمرارية البيانات بعد حذف الكاش أو تحديث التطبيق. استخدمها بحذر."
        : "This demo version runs entirely locally on your device. All data is stored in the browser's local storage. We do not guarantee data continuity after clearing cache or updating the application. Use with caution.",
    },
    {
      title: locale === "ar" ? "تعديل الشروط" : "Modification of Terms",
      content: locale === "ar"
        ? "نحتفظ بالحق في تعديل هذه الشروط في أي وقت. سيتم إخطار المستخدمين بالتغييرات الهامة عبر الإشعارات داخل التطبيق. استمرار استخدام التطبيق بعد التعديل يعني موافقتك على الشروط الجديدة."
        : "We reserve the right to modify these terms at any time. Users will be notified of significant changes through in-app notifications. Continued use of the application after modification constitutes acceptance of the new terms.",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-4" dir="rtl">
      <div className="flex items-center gap-3 mb-6 pt-4">
        <button type="button" onClick={() => navigate(-1)} className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center active:scale-95 shadow-sm cursor-pointer">
          <span className="material-symbols-outlined text-xl text-slate-600 dark:text-slate-300">arrow_forward</span>
        </button>
        <h1 className="text-lg font-bold text-slate-800 dark:text-white">{locale === "ar" ? "شروط الاستخدام" : "Terms of Service"}</h1>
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

export default Terms;
