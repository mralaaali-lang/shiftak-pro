import React from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUI } from "../context/UIContext";

const faqData = [
  { q: "كيف أبدأ وردية جديدة؟", a: "من الشاشة الرئيسية، اضغط على زر 'بدء الوردية' وأدخل قراءة العداد ويمكنك تسجيل التوصيلات عبر المحادثة." },
  { q: "كيف أسجل توصيلة؟", a: "أثناء الوردية النشطة، اكتب في المحادثة صيغة مثل: 'كريم 50 والعميل 60' وسيقوم المساعد الذكي بتسجيلها." },
  { q: "ماذا أفعل عند نهاية الوردية؟", a: "اضغط على 'إنهاء الوردية' وأدخل قراءة العداد النهائية. سيتم إنشاء تقرير كامل بالأرباح." },
  { q: "كيف أتواصل مع الدعم الفني؟", a: "يمكنك مراسلتنا عبر هذا النموذج وسيتم الرد عليك في أقرب وقت ممكن." },
];

const SupportChat: React.FC = () => {
  const navigate = useNavigate();
  const { locale } = useUI();
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;
    setSent(true);
    setName("");
    setMessage("");
    setTimeout(() => setSent(false), 3000);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-4" dir="rtl">
      <div className="flex items-center gap-3 mb-6 pt-4">
        <button type="button" onClick={() => navigate(-1)} className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center active:scale-95 shadow-sm cursor-pointer">
          <span className="material-symbols-outlined text-xl text-slate-600 dark:text-slate-300">arrow_forward</span>
        </button>
        <h1 className="text-lg font-bold text-slate-800 dark:text-white">{locale === "ar" ? "الدعم الفني" : "Support"}</h1>
      </div>

      <div className="space-y-4 max-w-md mx-auto">
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-700">
          <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-3">{locale === "ar" ? "الأسئلة الشائعة" : "FAQ"}</h2>
          <div className="space-y-2">
            {faqData.map((faq, i) => (
              <div key={i} className="border border-slate-100 dark:border-slate-700 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedFaq(expandedFaq === i ? null : i)}
                  className="w-full p-3 text-right text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${expandedFaq === i ? "rotate-180" : ""}`}>expand_more</span>
                </button>
                {expandedFaq === i && (
                  <div className="p-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed bg-white dark:bg-slate-800">{faq.a}</div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-700">
          <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-3">{locale === "ar" ? "راسلنا" : "Contact Us"}</h2>
          {sent ? (
            <div className="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 p-4 rounded-xl text-center text-xs font-bold">
              {locale === "ar" ? "تم إرسال رسالتك بنجاح! سنرد عليك قريباً." : "Your message has been sent! We'll get back to you soon."}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder={locale === "ar" ? "الاسم" : "Your Name"} className="w-full p-3 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0dccf2]" required />
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder={locale === "ar" ? "اكتب رسالتك هنا..." : "Type your message here..."} rows={4} className="w-full p-3 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0dccf2] resize-none" required />
              <button type="submit" className="w-full py-3 bg-[#0dccf2] text-white rounded-xl font-bold text-xs shadow-lg shadow-cyan-100 dark:shadow-none active:scale-[0.98] transition-all cursor-pointer">
                {locale === "ar" ? "إرسال" : "Send"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default SupportChat;
