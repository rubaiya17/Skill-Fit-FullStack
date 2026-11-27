import React from "react";
import {
  ShieldCheck,
  Clock,
  BriefcaseBusiness,
  Sparkles,
  HelpCircle,
  Mail,
  ArrowRight,
} from "lucide-react";
import { tr } from "../i18n";

export default function InfoPages({ page, lang, onNavigate }) {
  if (page === "help") {
    const faqs =
      lang === "bn"
        ? [
            [
              "টাইম ক্রেডিট কীভাবে কাজ করে?",
              "কাউকে ১ ঘণ্টা শেখালে ৬০ ক্রেডিট ও ৩০ মিনিট শেখালে ৩০ ক্রেডিট অর্জিত হয়। শিক্ষার্থী ও শিক্ষক উভয়ে সম্পন্ন নিশ্চিত করার পরই ক্রেডিট যোগ হয়।",
            ],
            [
              "টাইম ক্রেডিট কি টাকায় তোলা যায়?",
              "না। টাইম ক্রেডিট নগদ টাকা নয় এবং ক্যাশ করা বা প্ল্যাটফর্মের বাইরে বিক্রি করা যায় না।",
            ],
            [
              "অ্যাকাউন্টে ক্রেডিট না থাকলে কীভাবে শিখব?",
              "আপনি ফ্রি সেশন নিতে পারেন, পেইড সেশন বেছে নিতে পারেন, অথবা আগে আপনার জানা কোনো দক্ষতা শিখিয়ে ক্রেডিট অর্জন করতে পারেন।",
            ],
            [
              "অফলাইন সেশন বা কাজের সময় নিরাপত্তা কীভাবে নিশ্চিত করব?",
              'সরাসরি দেখা করার ক্ষেত্রে সর্বদা নিরাপদ জনসমাগমপূর্ণ স্থান বেছে নিন এবং কোনো সমস্যা দেখলে "সমস্যা রিপোর্ট করুন" ব্যবহার করুন।',
            ],
          ]
        : [
            [
              "How do Time Credits work?",
              "Teaching for 1 hour earns 60 Time Credits (30 minutes = 30 credits). Credits only settle after both the learner and teacher confirm the session is completed.",
            ],
            [
              "Can Time Credits be withdrawn as cash?",
              "No. Time Credits are strictly platform learning credits—they are not money and cannot be cashed out or transferred outside Skill Fit.",
            ],
            [
              "What if I have 0 Time Credits?",
              "You can learn from teachers offering Free or optional Paid sessions, or teach a skill you know first to earn Time Credits.",
            ],
            [
              "How do I stay safe during offline sessions or quick jobs?",
              "Always meet in safe, public places. Minors under 18 require guardian details/consent and cannot access adult-only work.",
            ],
          ];

    return (
      <div className="narrow-page">
        <div className="page-head-clean">
          <h1>
            <HelpCircle size={24} /> {tr(lang, "helpCenter")}
          </h1>
          <p>
            {lang === "bn"
              ? "সহজ প্রশ্নোত্তর ও ব্যবহারের নির্দেশিকা।"
              : "Simple answers to help you get started on Skill Fit."}
          </p>
        </div>
        <div className="stack-list">
          {faqs.map(([q, a]) => (
            <div className="clean-card" key={q}>
              <h3 className="card-title">{q}</h3>
              <p className="card-summary">{a}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === "contact") {
    return (
      <div className="narrow-page">
        <div className="page-head-clean">
          <h1>
            <Mail size={24} /> {tr(lang, "contact")}
          </h1>
          <p>
            {lang === "bn"
              ? "সাহায্য বা রিপোর্টের জন্য নিচের মাধ্যম ব্যবহার করুন।"
              : "Need help or want to report a safety concern?"}
          </p>
        </div>
        <div className="clean-card">
          <h3 className="card-title">
            {lang === "bn" ? "নিরাপত্তা ও সাপোর্ট" : "Support & Safety Team"}
          </h3>
          <p className="card-summary">
            {lang === "bn"
              ? 'লগইন করা অবস্থায় যেকোনো লিস্টিং, সেশন বা ইউজার সংক্রান্ত সমস্যার জন্য "নিরাপত্তা ও রিপোর্ট" পেজ থেকে সরাসরি রিপোর্ট বা ডিসপিউট জমা দিতে পারেন।'
              : "When signed in, you can submit reports, disputes, or block requests directly from the Safety & Reports page so our moderation team can review them."}
          </p>
          <div className="inline-actions" style={{ marginTop: 16 }}>
            <button
              className="btn btn-primary"
              onClick={() => onNavigate("safety")}
            >
              {tr(lang, "safetyCenter")} <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (page === "terms") {
    return (
      <div className="narrow-page">
        <div className="page-head-clean">
          <h1>
            <ShieldCheck size={24} /> {tr(lang, "termsPrivacy")}
          </h1>
          <p>
            {lang === "bn"
              ? "সবার নিরাপত্তার জন্য আমাদের মূল নিয়মাবলি।"
              : "Core rules that keep Skill Fit safe, fair, and trustworthy."}
          </p>
        </div>
        <div className="stack-list">
          <div className="clean-card">
            <h3 className="card-title">
              {lang === "bn" ? "টাইম ক্রেডিট নীতিমালা" : "Time Credit Policy"}
            </h3>
            <p className="card-summary">{tr(lang, "creditRuleSub")}</p>
          </div>
          <div className="clean-card">
            <h3 className="card-title">
              {lang === "bn"
                ? "নিরাপত্তা ও বয়সসীমা"
                : "Safety & Age Eligibility"}
            </h3>
            <p className="card-summary">
              {lang === "bn"
                ? "১৮ বছরের কম বয়সীরা প্রাপ্তবয়স্ক কাজের আবেদন করতে পারবে না এবং নিরাপদ কাজে অভিভাবকের সম্মতি ও যোগাযোগ নম্বর আবশ্যক। অফলাইন কাজের জন্য নিরাপদ জনসমাগমপূর্ণ স্থান ব্যবহার করুন।"
                : "Users under 18 are restricted from adult work and must provide guardian consent for eligible supervised opportunities. Offline meetings should take place in safe, public locations."}
            </p>
          </div>
          <div className="clean-card">
            <h3 className="card-title">
              {lang === "bn"
                ? "ব্যক্তিগত তথ্যের সুরক্ষা"
                : "Privacy Protection"}
            </h3>
            <p className="card-summary">
              {lang === "bn"
                ? "আপনার পাসওয়ার্ড এনক্রিপ্টেড থাকে এবং অপ্রয়োজনীয় ব্যক্তিগত তথ্য পাবলিক সার্চে দেখানো হয় না।"
                : "Passwords are encrypted and private contact details are protected from unauthorized access."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Default: About Skill Fit
  return (
    <div className="narrow-page">
      <div className="page-head-clean">
        <h1>{tr(lang, "about")} — Skill Fit</h1>
        <p>{tr(lang, "heroDesc")}</p>
      </div>
      <div className="two-col-grid">
        <div className="clean-card">
          <span className="service-badge service-badge-skill">
            <Sparkles size={15} /> {tr(lang, "skillExchange")}
          </span>
          <h3 className="card-title" style={{ marginTop: 12 }}>
            {tr(lang, "skillCardTitle")}
          </h3>
          <p className="card-summary">{tr(lang, "creditRuleSub")}</p>
        </div>
        <div className="clean-card">
          <span className="service-badge service-badge-job">
            <BriefcaseBusiness size={15} /> {tr(lang, "quickJobs")}
          </span>
          <h3 className="card-title" style={{ marginTop: 12 }}>
            {tr(lang, "jobCardTitle")}
          </h3>
          <p className="card-summary">{tr(lang, "jobCardDesc")}</p>
        </div>
      </div>
      <div className="clean-card" style={{ marginTop: 18 }}>
        <div className="user-row">
          <Clock size={22} />
          <div>
            <h3 className="card-title">{tr(lang, "howItWorks")}</h3>
            <p className="card-summary">
              {lang === "bn"
                ? "একটি একাউন্ট দিয়েই আপনি শেখাতে, শিখতে, নিজের ফ্রি সময় জানাতে এবং কুইক জবে আবেদন করতে পারবেন। প্রতিষ্ঠানগুলো আলাদা অর্গানাইজেশন প্রোফাইল থেকে কর্মী খুঁজে নিতে পারবে।"
                : "With one individual account, you can teach skills, learn new skills, publish your work availability, and apply to quick jobs. Organizations get dedicated tools to post jobs and manage applicants."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
