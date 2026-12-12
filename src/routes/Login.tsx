import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useUI } from "../context/UIContext";
import { getItem } from "../services/storage.service";
import { motion, AnimatePresence } from "framer-motion";
import { Bike, ChevronLeft, Globe, Lock, Menu, X, Phone, Send, KeyRound, Shield } from "lucide-react";

const i18n = {
  ar: {
    appName: "ديليفر هيرو",
    badge: "حسابك وصيانة مركبتك في مكان واحد! 🛠️",
    heroTitle: "مساعدك الذكي لإدارة",
    heroTitleSpan: "ديليفر هيرو",
    googleBtn: "الدخول بحساب جوجل",
    divider: "أو برقم الموبايل",
    phonePlaceholder: "01xxxxxxxxx",
    passwordPlaceholder: "كلمة المرور",
    loginBtn: "دخول",
    signupLink: "معندكش حساب؟",
    signupBtn: "أنشئ حساب مساعد دلوقتي",
    signupTitle: "الاسم بالكامل",
    signupBtnText: "إنشاء حساب",
    phoneError: "الرقم ده مش مسجل عندنا",
    googleError: "سجل بحساب جوجل الأول بالأسفل",
    menuTitle: "ديليفر هيرو",
    menuFeatures: "إيه اللي بيقدمه التطبيق؟",
    menuHowTo: "ازاي تبدأ تستخدمه؟",
    menuNeeds: "محتاج إيه عشان تبدأ؟",
    menuRegister: "سجل بياناتك",
    benefits: "إيه اللي بيقدمه التطبيق؟",
    benefitsList: [
      { icon: "LayoutDashboard", title: "إدارة ذكية للحساب", desc: "تابع تقاريرك، مستنداتك، وجلساتك من مكان واحد." },
      { icon: "Wrench", title: "ورشة صيانة رقمية", desc: "متابعة دقيقة لحالة الزيت، الفرامل، الإطارات، والمحرك." },
      { icon: "ShieldCheck", title: "أمان وجدولة", desc: "تنظيم وردياتك وحماية بياناتك بأحدث التقنيات." },
    ],
    stepsTitle: "ازاي تبدأ تستخدمه؟",
    steps: [
      { num: "01", title: "إنشاء الحساب", desc: "سجل بياناتك ككابتن لربط حسابك بالمساعد الذكي." },
      { num: "02", title: "إضافة المركبة", desc: "أدخل بيانات مركبتك وحدث حالة الصيانة الدورية." },
      { num: "03", title: "بدء الإدارة", desc: "تابع تقاريرك، نظم وردياتك، وراقب صحة مركبتك يومياً." },
    ],
    requirements: "محتاج إيه عشان تبدأ؟",
    reqList: [
      "أن تكون كابتن مسجل في المنصة",
      "وجود مركبة (سكوتر أو سيارة) مسجلة",
      "هاتف ذكي يعمل بنظام Android أو iOS",
      "الرغبة في تنظيم صيانة مركبتك باحترافية",
    ],
    readyTitle: "جاهز تنظم وقتك وصيانتك؟",
    readyDesc: "سجل بياناتك وفعل مساعدك الشخصي لإدارة حساب الكابتن.",
    manualLabel: "أو املأ البيانات يدوياً",
    firstName: "الاسم الأول",
    lastName: "اسم العائلة",
    mobileLabel: "رقم الموبايل",
    governorate: "المحافظة",
    vehicleType: "نوع وسيلة التوصيل",
    submitOrder: "إنشاء حساب المساعد",
    faqTitle: "الأسئلة الشائعة",
    faq: [
      { q: "إزاي التطبيق بيعرف حالة مركبتي؟", a: "عن طريق إدخالك لعدادات الكيلومترات بشكل دوري وتحديث حالة الأجزاء بعد صيانتها." },
      { q: "هل التطبيق بيصلح المركبة فعلاً؟", a: "التطبيق هو مساعد رقمي ينبهك بمواعيد الصيانة ويتابع معك صحة الأجزاء لمنع الأعطال المفاجئة." },
      { q: "إزاي أضيف مركبة جديدة؟", a: "من خلال القائمة الجانبية > مركباتي > تغيير > إضافة بيانات السيارة." },
    ],
    // FIX: Add forgot/resend i18n keys
    forgotPassword: "نسيت كلمة المرور؟",
    forgotTitle: "استعادة كلمة المرور",
    forgotDesc: "أدخل بريدك الإلكتروني المسجل وسنرسل لك رابط إعادة التعيين.",
    forgotEmailPlaceholder: "البريد الإلكتروني",
    sendResetLink: "إرسال رابط إعادة التعيين",
    resetSent: "تم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني.",
    resendConfirm: "إعادة إرسال رابط التأكيد",
    confirmResent: "تم إرسال رابط التأكيد مجدداً.",
    emailRequired: "من فضلك أدخل البريد الإلكتروني",
    footer: "© 2025 ديليفر هيرو - المساعد الذكي. جميع الحقوق محفوظة.",
    admin: "دخول الإدارة",
  },
  en: {
    appName: "Deliver Hero",
    badge: "Account & Vehicle Maintenance in one place! 🛠️",
    heroTitle: "Your Smart Assistant for",
    heroTitleSpan: "Deliver Hero",
    googleBtn: "Login with Google",
    divider: "Or by Phone Number",
    phonePlaceholder: "01xxxxxxxxx",
    passwordPlaceholder: "Password",
    loginBtn: "Login",
    signupLink: "Don't have an account?",
    signupBtn: "Create Assistant Account",
    signupTitle: "Full Name",
    signupBtnText: "Create Account",
    phoneError: "Number not registered",
    googleError: "Register with Google first below",
    menuTitle: "Deliver Hero",
    menuFeatures: "What does the app offer?",
    menuHowTo: "How to start using it?",
    menuNeeds: "What do you need?",
    menuRegister: "Register Now",
    benefits: "What does the app offer?",
    benefitsList: [
      { icon: "LayoutDashboard", title: "Smart Account Management", desc: "Track your reports, documents, and sessions in one place." },
      { icon: "Wrench", title: "Maintenance Hub", desc: "Precise tracking of oil, brakes, tires, and engine health." },
      { icon: "ShieldCheck", title: "Security & Scheduling", desc: "Organize your shifts and protect your data." },
    ],
    stepsTitle: "How to start using it?",
    steps: [
      { num: "01", title: "Create Account", desc: "Register your captain details to link with smart assistant." },
      { num: "02", title: "Vehicle Setup", desc: "Enter vehicle details and update maintenance status." },
      { num: "03", title: "Start Management", desc: "Track reports, organize shifts, and monitor health daily." },
    ],
    requirements: "What do you need?",
    reqList: [
      "Be a registered captain in the platform",
      "Have a registered vehicle (Scooter or Car)",
      "Android or iOS Smartphone",
      "Desire to organize vehicle maintenance professionally",
    ],
    readyTitle: "Ready to organize your time?",
    readyDesc: "Register and activate your personal assistant for account management.",
    manualLabel: "Or fill details manually",
    firstName: "First Name",
    lastName: "Last Name",
    mobileLabel: "Mobile Number",
    governorate: "Governorate",
    vehicleType: "Vehicle Type",
    submitOrder: "Create Assistant Account",
    faqTitle: "Frequently Asked Questions",
    faq: [
      { q: "How does the app know my vehicle status?", a: "By periodically entering mileage and updating part statuses after maintenance." },
      { q: "Does the app actually fix the vehicle?", a: "The app is a digital assistant that alerts you to maintenance schedules and tracks part health." },
      { q: "How do I add a new vehicle?", a: "Through the Side Menu > My Vehicles > Change > Add car data." },
    ],
    forgotPassword: "Forgot Password?",
    forgotTitle: "Reset Password",
    forgotDesc: "Enter your registered email and we'll send you a reset link.",
    forgotEmailPlaceholder: "Email Address",
    sendResetLink: "Send Reset Link",
    resetSent: "Reset link sent to your email.",
    resendConfirm: "Resend Confirmation Link",
    confirmResent: "Confirmation link resent.",
    emailRequired: "Please enter your email",
    footer: "© 2025 Deliver Hero - Smart Assistant. All rights reserved.",
    admin: "Admin Panel",
  },
};

const GOVERNORATES = ["القاهرة", "الجيزة", "الإسكندرية", "المنصورة", "طنطا", "المحلة الكبرى", "أسيوط"];
const VEHICLES = ["سكوتر / موتوسيكل", "سيارة ملاكي"];

const Login: React.FC = () => {
  const navigate = useNavigate();
  // FIX: Add resendConfirmation and resetPassword
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, resendConfirmation, resetPassword, isAuthenticated, currentUserRole } = useAuth();
  const { locale, toggleLang } = useUI();
  const txt = i18n[locale];
  const isAr = locale === "ar";
  const dir = isAr ? "rtl" : "ltr";

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  // FIX: Add signup form state for governorate/vehicle + forgot password modal
  const [signupGovernorate, setSignupGovernorate] = useState("");
  const [signupVehicle, setSignupVehicle] = useState("");
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [showResendBtn, setShowResendBtn] = useState(false);
  const [lastSignupEmail, setLastSignupEmail] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [regPhone, setRegPhone] = useState("");

  const handleGoogle = async () => {
    setError("");
    try { await signInWithGoogle(); }
    catch { setError(txt.googleError); }
  };

  // FIX #1: Remove mandatory gatekeeper from handleQuickLogin; just call signInWithEmail directly
  const handleLoginClick = async () => {
    setError("");
    setSuccessMsg("");
    setIsLoading(true);
    try {
      await signInWithEmail(phone.trim() + "@deliveryhero.app", password);
    } catch (err) {
      setError(err instanceof Error ? err.message : txt.phoneError);
    } finally { setIsLoading(false); }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setShowResendBtn(false);
    setIsLoading(true);
    try {
      const form = e.currentTarget as HTMLFormElement;
      const formData = new FormData(form);
      const firstName = (formData.get("firstName") as string) || "";
      const lastName = (formData.get("lastName") as string) || "";
      const signupName = `${firstName} ${lastName}`.trim();
      if (!signupName) {
        setError(isAr ? "من فضلك أدخل الاسم بالكامل" : "Enter your full name");
        setIsLoading(false);
        return;
      }
      if (password.length < 6) {
        setError(isAr ? "كلمة المرور يجب أن تكون 6 أحرف على الأقل" : "Password must be at least 6 characters");
        setIsLoading(false);
        return;
      }
      if (regPhone.trim().length < 10) {
        setError(isAr ? "رقم الهاتف غير صحيح" : "Invalid phone number");
        setIsLoading(false);
        return;
      }
      // FIX: Pass governorate and vehicle as metadata
      const meta: Record<string, string> = {};
      if (signupGovernorate) meta.governorate = signupGovernorate;
      if (signupVehicle) meta.vehicle_type = signupVehicle;
      const email = regPhone.trim() + "@deliveryhero.app";
      setLastSignupEmail(email);
      await signUpWithEmail(email, password, signupName, meta);
    } catch (err) {
      const msg = err instanceof Error ? err.message : txt.phoneError;
      setError(msg);
      // FIX: Show resend button if email confirmation needed
      if (msg.includes("تأكيد") || msg.includes("confirm")) {
        setShowResendBtn(true);
        setLastSignupEmail(regPhone.trim() + "@deliveryhero.app");
      }
    } finally { setIsLoading(false); }
  };

  // FIX: Resend confirmation handler
  const handleResendConfirm = async () => {
    setError("");
    setSuccessMsg("");
    setIsLoading(true);
    try {
      await resendConfirmation(lastSignupEmail);
      setSuccessMsg(txt.confirmResent);
    } catch (err) {
      setError(err instanceof Error ? err.message : txt.phoneError);
    } finally { setIsLoading(false); }
  };

  // FIX: Forgot password handler
  const handleForgotPassword = async () => {
    setError("");
    setSuccessMsg("");
    if (!forgotEmail.trim()) {
      setError(txt.emailRequired);
      return;
    }
    setIsLoading(true);
    try {
      await resetPassword(forgotEmail.trim());
      setSuccessMsg(txt.resetSent);
      setTimeout(() => setShowForgotModal(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : txt.phoneError);
    } finally { setIsLoading(false); }
  };

  // FIX: Reset signup email when typing new regPhone
  useEffect(() => {
    if (regPhone.trim().length >= 10) {
      setLastSignupEmail(regPhone.trim() + "@deliveryhero.app");
    }
  }, [regPhone]);

  return (
    <>
      <style>{`
        body { background: #F4F4F6 !important; background-color: #F4F4F6 !important; }
        .dark body, body.dark { background: #F4F4F6 !important; background-color: #F4F4F6 !important; }
      `}</style>
      <div className="bg-gray-100 min-h-screen flex justify-center" dir={dir}>
        <div className="w-full max-w-[500px] bg-white shadow-2xl relative min-h-screen flex flex-col">
          {/* ===== NAVBAR ===== */}
          <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md w-full shrink-0">
            <div className="px-6 h-16 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="bg-red-600 p-1.5 rounded-lg shrink-0">
                  <Bike className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-red-800">{txt.appName}</span>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={toggleLang}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-600 flex items-center gap-1 cursor-pointer">
                  <Globe className="w-4 h-4" />
                  <span className="font-bold text-[10px] uppercase">{isAr ? "EN" : "AR"}</span>
                </button>
                <button type="button" onClick={() => setMenuOpen(!menuOpen)}
                  className="text-gray-600 p-2 cursor-pointer">
                  {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
              </div>
            </div>
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden bg-white border-t border-gray-100 shadow-2xl"
                  dir={dir}>
                  <div className="p-6 space-y-4">
                    {[txt.menuFeatures, txt.menuHowTo, txt.menuNeeds].map((item) => (
                      <button key={item} type="button" onClick={() => setMenuOpen(false)}
                        className="block w-full text-right font-bold py-2 border-b border-gray-50 text-gray-700 cursor-pointer">
                        {item}
                      </button>
                    ))}
                    <button type="button" onClick={() => { setMenuOpen(false); document.getElementById("register")?.scrollIntoView({ behavior: "smooth" }); }}
                      className="w-full bg-red-600 text-white py-4 rounded-xl font-bold text-center shadow-lg cursor-pointer">
                      {txt.menuRegister}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </nav>

          {/* ===== HERO ===== */}
          <section className="bg-gray-50 pt-8 pb-12 overflow-hidden shrink-0">
            <div className="px-6">
              <div className="flex flex-col gap-8">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6 }}
                  className={isAr ? "text-right" : "text-left"}>
                  <span className="inline-block py-1 px-4 rounded-full bg-red-100 text-red-600 font-bold text-[10px] mb-4">
                    {txt.badge}
                  </span>
                  <h1 className="text-3xl font-black text-gray-900 leading-tight mb-2">
                    {txt.heroTitle} <br />
                    <span className="text-red-600">{txt.heroTitleSpan}</span>
                  </h1>

                  <div className="mt-8 space-y-4">
                    <button type="button" onClick={handleGoogle}
                      className="w-full flex items-center justify-center gap-3 bg-white border-2 border-gray-100 py-3.5 rounded-2xl font-bold text-gray-700 hover:bg-gray-50 transition-all shadow-sm active:scale-95 cursor-pointer">
                      <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                      </svg>
                      {txt.googleBtn}
                    </button>

                    <div className="flex items-center gap-4">
                      <div className="h-px bg-gray-200 flex-1" />
                      <span className="text-gray-400 text-[10px] font-bold">{txt.divider}</span>
                      <div className="h-px bg-gray-200 flex-1" />
                    </div>

                      <div className="space-y-3">
                      <div className="relative">
                        <Phone className={`w-4 h-4 absolute ${isAr ? "right-3" : "left-3"} top-1/2 -translate-y-1/2 text-gray-400`} />
                        <input type="tel" required value={phone} onChange={(e) => { setPhone(e.target.value); setError(""); }}
                          className={`w-full ${isAr ? "pr-10 pl-4" : "pl-10 pr-4"} py-3.5 rounded-2xl border-2 border-gray-100 focus:border-red-600 outline-none transition-all text-left font-bold text-base`}
                          placeholder="01xxxxxxxxx" />
                      </div>
                      <div className="relative">
                        <Lock className={`w-4 h-4 absolute ${isAr ? "right-3" : "left-3"} top-1/2 -translate-y-1/2 text-gray-400`} />
                        <input type="password" required value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }}
                          className={`w-full ${isAr ? "pr-10 pl-4" : "pl-10 pr-4"} py-3.5 rounded-2xl border-2 border-gray-100 focus:border-red-600 outline-none transition-all text-left font-bold text-base`}
                          placeholder={txt.passwordPlaceholder} />
                      </div>
                      {error && <p className="text-red-600 text-[10px] font-bold">{error}</p>}
                      {/* FIX: Forgot Password link */}
                      <div className="flex justify-between items-center">
                        <button type="button" onClick={() => setShowForgotModal(true)}
                          className="text-[11px] text-red-600 font-bold hover:text-red-700 transition-colors cursor-pointer border-b border-red-200 hover:border-red-400">
                          {txt.forgotPassword}
                        </button>
                      </div>
                      <button type="button" onClick={handleLoginClick}
                        className="w-full bg-red-600 text-white py-4 rounded-2xl font-black text-lg shadow-xl shadow-red-200 hover:bg-red-700 active:scale-95 transition-all cursor-pointer">
                        {txt.loginBtn}
                      </button>
                    </div>

                    <div className="text-center pt-2">
                      <p className="text-gray-500 text-sm font-medium">
                        {txt.signupLink}{" "}
                        <button type="button" onClick={() => { setError(""); setSuccessMsg(""); document.getElementById("register")?.scrollIntoView({ behavior: "smooth" }); }}
                          className="text-red-600 font-black border-b-2 border-red-600 cursor-pointer">
                          {txt.signupBtn}
                        </button>
                      </p>
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.6, delay: 0.2 }}>
                  <div className="relative z-10 rounded-[2.5rem] overflow-hidden shadow-2xl">
                    <img src="/photo-1617347454431-f49d7ff5c3b1.avif" alt="Rider" loading="lazy"
                      className="w-full h-48 object-cover" />
                  </div>
                </motion.div>
              </div>
            </div>
          </section>

          {/* ===== BENEFITS ===== */}
          <section id="benefits" className="py-16 bg-white shrink-0">
            <div className="px-4">
              <h2 className="text-2xl font-black text-center mb-12 text-gray-900">{txt.benefits}</h2>
              <div className="space-y-4">
                {txt.benefitsList.map((b, i) => (
                  <motion.div key={i}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.4, delay: i * 0.1 }}
                    className="p-6 rounded-[2rem] bg-gray-50 border border-gray-100 flex gap-5 items-center">
                    <div className="bg-red-50 w-14 h-14 rounded-2xl flex items-center justify-center shrink-0">
                      <svg className="w-7 h-7 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d={["M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm0 8a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zm12 0a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z",
                            "M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76a1 1 0 000 1.4z",
                            "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                          ][i % 3]} />
                      </svg>
                    </div>
                    <div className={isAr ? "text-right" : "text-left"}>
                      <h3 className="font-bold text-gray-900">{b.title}</h3>
                      <p className="text-gray-500 text-xs mt-1">{b.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* ===== STEPS ===== */}
          <section id="steps" className="bg-red-600 text-white py-16 shrink-0">
            <div className="px-6">
              <h2 className="text-2xl font-black text-center mb-12">{txt.stepsTitle}</h2>
              <div className="space-y-10">
                {txt.steps.map((s, i) => (
                  <motion.div key={i}
                    initial={{ opacity: 0, x: isAr ? 20 : -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.4, delay: i * 0.1 }}
                    className={`relative flex gap-5 items-start ${isAr ? "flex-row" : "flex-row"}`}>
                    <span className="text-5xl font-black opacity-10 leading-none shrink-0">{s.num}</span>
                    <div className={isAr ? "text-right" : "text-left"}>
                      <h3 className="font-black text-xl mb-1">{s.title}</h3>
                      <p className="text-red-100 text-sm">{s.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* ===== REQUIREMENTS ===== */}
          <section id="requirements" className="bg-gray-900 text-white py-12 px-6 shrink-0">
            <h2 className="text-2xl font-black mb-8">{txt.requirements}</h2>
            <ul className="space-y-5">
              {txt.reqList.map((item, i) => (
                <motion.li key={i}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: i * 0.08 }}
                  className="flex items-center gap-4 group">
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center group-hover:bg-red-600 transition-colors shrink-0">
                    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      {i === 0 ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /> :
                       i === 1 ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /> :
                       i === 2 ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /> :
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />}
                    </svg>
                  </div>
                  <span className="text-gray-300 group-hover:text-white transition-colors text-sm">{item}</span>
                </motion.li>
              ))}
            </ul>
          </section>

          {/* ===== REGISTRATION FORM ===== */}
          <section id="register" className="bg-gray-50 py-16 shrink-0">
            <div className="px-6">
              <div className="bg-white rounded-[2.5rem] shadow-2xl overflow-hidden">
                <div className="bg-gray-900 p-8 text-white text-right">
                  <h2 className="text-2xl font-black mb-3">{txt.readyTitle}</h2>
                  <p className="text-gray-400 text-sm">{txt.readyDesc}</p>
                </div>
                <div className="p-8">
                  <button type="button" onClick={handleGoogle}
                    className="w-full mb-6 flex items-center justify-center gap-3 bg-white border-2 border-gray-100 py-4 rounded-2xl font-bold text-gray-700 shadow-sm active:scale-95 transition-all cursor-pointer">
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    {txt.googleBtn}
                  </button>

                  <div className="flex items-center gap-4 mb-6">
                    <div className="h-px bg-gray-100 flex-1" />
                    <span className="text-[10px] text-gray-300 font-bold uppercase">{txt.manualLabel}</span>
                    <div className="h-px bg-gray-100 flex-1" />
                  </div>

                  <form onSubmit={handleSignupSubmit} className="space-y-5" dir={dir}>
                    <div className="grid grid-cols-2 gap-4">
                      <input name="firstName" placeholder={txt.firstName} required
                        className="px-4 py-4 rounded-xl border border-gray-100 bg-gray-50 outline-none font-bold text-sm" />
                      {/* FIX: Make lastName required */}
                      <input name="lastName" placeholder={txt.lastName} required
                        className="px-4 py-4 rounded-xl border border-gray-100 bg-gray-50 outline-none font-bold text-sm" />
                    </div>
                    <div className="relative">
                      <Phone className={`w-4 h-4 absolute ${isAr ? "right-4" : "left-4"} top-1/2 -translate-y-1/2 text-gray-400`} />
                      <input type="tel" placeholder={txt.mobileLabel} required pattern="01[0125][0-9]{8}" value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className={`w-full ${isAr ? "pr-12" : "pl-12"} py-4 rounded-xl border border-gray-100 bg-gray-50 text-left font-bold text-sm outline-none`} />
                    </div>
                    <div className="relative">
                      <Lock className={`w-4 h-4 absolute ${isAr ? "right-4" : "left-4"} top-1/2 -translate-y-1/2 text-gray-400`} />
                      <input type="password" required minLength={6} value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`w-full ${isAr ? "pr-12" : "pl-12"} py-4 rounded-xl border border-gray-100 bg-gray-50 text-left font-bold text-sm outline-none`}
                        placeholder={txt.passwordPlaceholder} />
                    </div>
                    {password.length > 0 && (
                      <PasswordStrengthBar password={password} isAr={isAr} />
                    )}
                    {/* FIX: Add value + onChange to governorate select */}
                    <select value={signupGovernorate} onChange={(e) => setSignupGovernorate(e.target.value)}
                      className="w-full px-4 py-4 rounded-xl border border-gray-100 bg-gray-50 outline-none font-bold text-sm">
                      <option value="">{isAr ? "-- اختر المحافظة --" : "-- Select Governorate --"}</option>
                      {GOVERNORATES.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                    {/* FIX: Add value + onChange to vehicle type select */}
                    <select value={signupVehicle} onChange={(e) => setSignupVehicle(e.target.value)}
                      className="w-full px-4 py-4 rounded-xl border border-gray-100 bg-gray-50 outline-none font-bold text-sm">
                      <option value="">{isAr ? "-- اختر نوع وسيلة التوصيل --" : "-- Select Vehicle Type --"}</option>
                      {VEHICLES.map((v) => <option key={v} value={v}>{v}</option>)}
                    </select>
                    {error && <p className="text-red-600 text-[10px] font-bold">{error}</p>}
                    {successMsg && <p className="text-green-600 text-[10px] font-bold">{successMsg}</p>}
                    {/* FIX: Show resend confirmation button */}
                    {showResendBtn && (
                      <button type="button" onClick={handleResendConfirm} disabled={isLoading}
                        className="w-full flex items-center justify-center gap-2 bg-orange-50 border border-orange-200 text-orange-700 py-3 rounded-xl text-sm font-bold hover:bg-orange-100 transition-all cursor-pointer">
                        <Send className="w-4 h-4" />
                        {txt.resendConfirm}
                      </button>
                    )}
                    <button type="submit"
                      className="w-full bg-red-600 text-white py-5 rounded-2xl font-black text-base shadow-xl shadow-red-200 active:scale-95 transition-all cursor-pointer">
                      {txt.submitOrder}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </section>

          {/* ===== FAQ ===== */}
          <section className="bg-white py-16 shrink-0">
            <div className="px-6 space-y-4">
              <h2 className="text-2xl font-black text-center mb-10 text-gray-900">{txt.faqTitle}</h2>
              {txt.faq.map((f, i) => (
                <motion.div key={i}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.35, delay: i * 0.08 }}>
                  <details className="border-2 border-gray-50 p-5 rounded-[2rem] bg-gray-50 group overflow-hidden">
                    <summary onClick={(e) => { e.preventDefault(); setOpenFaq(openFaq === i ? null : i); }}
                      className="font-bold cursor-pointer list-none flex justify-between items-center text-gray-900 text-sm">
                      <span>{f.q}</span>
                      <ChevronLeft className={`w-5 h-5 text-gray-400 transition-transform ${openFaq === i ? "rotate-90" : ""} ${isAr ? "" : "rotate-180"}`} />
                    </summary>
                    <AnimatePresence>
                      {openFaq === i && (
                        <motion.p
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="mt-4 text-gray-600 leading-relaxed text-xs overflow-hidden">
                          {f.a}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </details>
                </motion.div>
              ))}
            </div>
          </section>

          {/* ===== FOOTER ===== */}
          <footer className="bg-gray-900 text-white py-10 text-center shrink-0">
            <p className="text-gray-500 text-[10px] mb-5">{txt.footer}</p>
            {/* FIX: Professional admin button — navigate with React Router + show lock icon */}
            <button type="button" onClick={() => {
              if (isAuthenticated && currentUserRole === "super-admin") {
                navigate("/super-admin");
              } else if (isAuthenticated) {
                navigate("/");
              } else {
                navigate("/login");
                setTimeout(() => {
                  document.getElementById("register")?.scrollIntoView({ behavior: "smooth" });
                }, 100);
              }
            }}
              className="group inline-flex items-center gap-1.5 text-[10px] text-gray-700 uppercase font-black hover:text-red-400 transition-all cursor-pointer">
              <Shield className="w-3 h-3 group-hover:text-red-400 transition-colors" />
              {txt.admin}
            </button>
          </footer>
        </div>
      </div>

      {/* ===== FORGOT PASSWORD MODAL ===== */}
      <AnimatePresence>
        {showForgotModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
            onClick={() => setShowForgotModal(false)}
            dir={dir}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl p-8 w-full max-w-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center mb-6">
                <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4">
                  <KeyRound className="w-7 h-7 text-red-600" />
                </div>
                <h3 className="text-xl font-black text-gray-900">{txt.forgotTitle}</h3>
                <p className="text-xs text-gray-500 mt-1">{txt.forgotDesc}</p>
              </div>
              <div className="space-y-4">
                <input type="email" value={forgotEmail} onChange={(e) => { setForgotEmail(e.target.value); setError(""); setSuccessMsg(""); }}
                  placeholder={txt.forgotEmailPlaceholder}
                  className="w-full px-4 py-4 rounded-xl border border-gray-100 bg-gray-50 outline-none font-bold text-sm text-center" />
                {error && <p className="text-red-600 text-[10px] font-bold text-center">{error}</p>}
                {successMsg && <p className="text-green-600 text-[10px] font-bold text-center">{successMsg}</p>}
                <button type="button" onClick={handleForgotPassword} disabled={isLoading}
                  className="w-full bg-red-600 text-white py-4 rounded-2xl font-bold text-sm shadow-lg shadow-red-200 hover:bg-red-700 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2">
                  {isLoading ? (
                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {txt.sendResetLink}
                </button>
                <button type="button" onClick={() => setShowForgotModal(false)}
                  className="w-full text-gray-500 py-3 rounded-xl text-sm font-bold hover:bg-gray-50 transition-all cursor-pointer">
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

const PasswordStrengthBar: React.FC<{ password: string; isAr: boolean }> = ({ password, isAr }) => {
  const level = (() => {
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;
    if (score <= 1) return { label: isAr ? "ضعيفة" : "Weak", color: "bg-red-500", width: "20%" };
    if (score === 2) return { label: isAr ? "مقبولة" : "Fair", color: "bg-orange-500", width: "40%" };
    if (score === 3) return { label: isAr ? "جيدة" : "Good", color: "bg-yellow-500", width: "60%" };
    if (score === 4) return { label: isAr ? "قوية" : "Strong", color: "bg-green-500", width: "80%" };
    return { label: isAr ? "قوية جداً" : "Very Strong", color: "bg-emerald-500", width: "100%" };
  })();

  return (
    <div className="space-y-1">
      <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full ${level.color} rounded-full transition-all duration-300`} style={{ width: level.width }} />
      </div>
      <p className="text-[10px] font-bold text-gray-400" style={{ direction: isAr ? "rtl" : "ltr" }}>{level.label}</p>
    </div>
  );
};

export default Login;
