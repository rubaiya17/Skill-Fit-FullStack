import React from "react";
import {
  Sparkles,
  BriefcaseBusiness,
  BookOpen,
  GraduationCap,
  Search,
  Users,
  Clock,
  MapPin,
  CalendarDays,
  ArrowRight,
  Building2,
  CheckCircle2,
  Wallet,
} from "lucide-react";
import { tr } from "../i18n";

export default function HomePage({
  user,
  lang,
  categories = [],
  teachers = [],
  quickJobs = [],
  availablePeople = [],
  onNavigate,
}) {
  const goProtected = (page, subTab) => {
    if (!user) return onNavigate("auth", "register");
    onNavigate(page, subTab);
  };

  return (
    <div className="home-wrap">
      {/* A. Minimal Hero Section */}
      <section className="hero-minimal">
        <div className="hero-minimal-inner">
          <span className="pill-eyebrow">{tr(lang, "heroEyebrow")}</span>
          <h1 className="hero-headline">
            {lang === "bn" ? (
              <>
                নিজের জানা দক্ষতা শেখান,
                <br />
                নতুন কিছু শিখুন,
                <br />
                খুঁজে নিন কাজের সুযোগ।
              </>
            ) : (
              <>
                Learn Something New.
                <br />
                Find Work.
                <br />
                Make Opportunities Happen.
              </>
            )}
          </h1>
          <p className="hero-subtext">{tr(lang, "heroDesc")}</p>
        </div>
      </section>

      {/* B. Two Prominent Service Cards */}
      <section className="two-services-grid">
        <div className="service-card service-skill">
          <div className="service-badge service-badge-skill">
            <Sparkles size={16} /> {tr(lang, "skillExchange")}
          </div>
          <h2>{tr(lang, "skillCardTitle")}</h2>
          <p>{tr(lang, "skillCardDesc")}</p>
          <div className="service-actions">
            <button
              className="btn btn-primary"
              onClick={() => goProtected("skillExchange", "skills")}
            >
              <BookOpen size={16} /> {tr(lang, "iWantToLearn")}
            </button>
            <button
              className="btn btn-soft"
              onClick={() => goProtected("skillExchange", "skills")}
            >
              <GraduationCap size={16} /> {tr(lang, "iCanTeach")}
            </button>
            <button
              className="btn btn-outline"
              onClick={() => onNavigate("skillExchange", "teachers")}
            >
              <Search size={16} /> {tr(lang, "exploreSkills")}
            </button>
          </div>
        </div>

        <div className="service-card service-job">
          <div className="service-badge service-badge-job">
            <BriefcaseBusiness size={16} /> {tr(lang, "quickJobs")}
          </div>
          <h2>{tr(lang, "jobCardTitle")}</h2>
          <p>{tr(lang, "jobCardDesc")}</p>
          <div className="service-actions">
            <button
              className="btn btn-primary"
              onClick={() => onNavigate("quickJobs", "browse")}
            >
              <Search size={16} /> {tr(lang, "findAJob")}
            </button>
            <button
              className="btn btn-soft"
              onClick={() => goProtected("quickJobs", "availability")}
            >
              <Clock size={16} /> {tr(lang, "iAmAvailable")}
            </button>
            <button
              className="btn btn-outline"
              onClick={() => goProtected("quickJobs", "post")}
            >
              <Users size={16} /> {tr(lang, "iNeedSomeone")}
            </button>
          </div>
        </div>
      </section>

      {/* C. Quick Action Section */}
      <section className="home-section">
        <div className="section-header-clean">
          <h2>{tr(lang, "whatToday")}</h2>
        </div>
        <div className="action-four-grid">
          <button
            className="action-tile"
            onClick={() => onNavigate("skillExchange", "teachers")}
          >
            <span className="tile-icon tile-teal">
              <BookOpen size={22} />
            </span>
            <h3>{tr(lang, "actionLearnTitle")}</h3>
            <p>{tr(lang, "actionLearnDesc")}</p>
          </button>
          <button
            className="action-tile"
            onClick={() => goProtected("skillExchange", "skills")}
          >
            <span className="tile-icon tile-purple">
              <GraduationCap size={22} />
            </span>
            <h3>{tr(lang, "actionTeachTitle")}</h3>
            <p>{tr(lang, "actionTeachDesc")}</p>
          </button>
          <button
            className="action-tile"
            onClick={() => onNavigate("quickJobs", "browse")}
          >
            <span className="tile-icon tile-amber">
              <BriefcaseBusiness size={22} />
            </span>
            <h3>{tr(lang, "actionJobTitle")}</h3>
            <p>{tr(lang, "actionJobDesc")}</p>
          </button>
          <button
            className="action-tile"
            onClick={() => goProtected("quickJobs", "post")}
          >
            <span className="tile-icon tile-blue">
              <Users size={22} />
            </span>
            <h3>{tr(lang, "actionHireTitle")}</h3>
            <p>{tr(lang, "actionHireDesc")}</p>
          </button>
        </div>
      </section>

      {/* D. Skill Discovery Section */}
      <section className="home-section">
        <div className="section-header-clean">
          <div>
            <h2>{tr(lang, "popularSkillsTitle")}</h2>
            <p>{tr(lang, "creditRuleTitle")}</p>
          </div>
          <button
            className="btn btn-outline"
            onClick={() => onNavigate("skillExchange", "teachers")}
          >
            {tr(lang, "exploreAllSkills")} <ArrowRight size={16} />
          </button>
        </div>

        {categories.length > 0 && (
          <div className="skill-chips-grid">
            {categories.slice(0, 8).map((cat) => (
              <button
                key={cat.slug}
                className="skill-chip-card"
                onClick={() =>
                  onNavigate("skillExchange", "teachers", {
                    category: cat.slug,
                  })
                }
              >
                <Sparkles size={16} />
                <span>{lang === "bn" ? cat.nameBn : cat.name}</span>
              </button>
            ))}
          </div>
        )}

        {teachers.length > 0 ? (
          <div className="cards-three-grid" style={{ marginTop: 20 }}>
            {teachers.map((t) => (
              <article className="clean-card" key={t._id}>
                <div className="clean-card-top">
                  <div className="user-row">
                    <div className="avatar">{t.name?.[0]?.toUpperCase()}</div>
                    <div>
                      <strong>{t.name}</strong>
                      <small>{t.address || "Bangladesh"}</small>
                    </div>
                  </div>
                  <span className="pill-soft">★ {t.averageRating || 0}</span>
                </div>
                <p className="card-summary">
                  {(t.teachSkills || [])
                    .slice(0, 3)
                    .map((s) => s.skillName)
                    .join(" · ")}
                </p>
                <button
                  className="btn btn-outline btn-full"
                  onClick={() =>
                    onNavigate("skillExchange", "teachers", {
                      teacherId: t._id,
                    })
                  }
                >
                  {tr(lang, "exploreSkills")} <ArrowRight size={15} />
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-box" style={{ marginTop: 18 }}>
            <p>
              {lang === "bn"
                ? "এখনো কোনো শিক্ষক স্কিল যোগ করেননি। আপনিই প্রথম স্কিল যোগ করুন!"
                : "No teachers listed yet. Be the first to share a skill!"}
            </p>
            <button
              className="btn btn-primary"
              onClick={() => goProtected("skillExchange", "skills")}
            >
              {tr(lang, "iCanTeach")}
            </button>
          </div>
        )}
      </section>

      {/* E. Quick Job Discovery Section */}
      <section className="home-section">
        <div className="section-header-clean">
          <div>
            <h2>{tr(lang, "latestQuickJobs")}</h2>
            <p>{tr(lang, "jobCardDesc")}</p>
          </div>
          <button
            className="btn btn-outline"
            onClick={() => onNavigate("quickJobs", "browse")}
          >
            {tr(lang, "findAJob")} <ArrowRight size={16} />
          </button>
        </div>

        {quickJobs.length > 0 ? (
          <div className="cards-three-grid">
            {quickJobs.map((j) => (
              <article className="clean-card" key={j._id}>
                <div className="clean-card-top">
                  <span className="pill-soft">
                    {j.workersNeeded} {lang === "bn" ? "জন প্রয়োজন" : "needed"}
                  </span>
                  <strong className="price-tag">
                    {j.paymentAmountBDT > 0
                      ? `৳${Number(j.paymentAmountBDT).toLocaleString("en-BD")}`
                      : tr(lang, "negotiable")}
                  </strong>
                </div>
                <h3 className="card-title">{j.title}</h3>
                <div className="meta-list">
                  <span>
                    <MapPin size={15} /> {j.location}
                  </span>
                  <span>
                    <CalendarDays size={15} />{" "}
                    {new Date(j.workDate).toLocaleDateString()}
                  </span>
                  <span>
                    <Clock size={15} /> {j.startTime} – {j.endTime}
                  </span>
                </div>
                <button
                  className="btn btn-primary btn-full"
                  onClick={() =>
                    onNavigate("quickJobs", "browse", { jobId: j._id })
                  }
                >
                  {tr(lang, "applyForJob")} <ArrowRight size={15} />
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-box">
            <p>
              {lang === "bn"
                ? "বর্তমানে কোনো কুইক জব নেই। প্রয়োজন হলে নতুন জব পোস্ট করুন।"
                : "No quick jobs posted yet. Post a short-term opportunity anytime."}
            </p>
            <button
              className="btn btn-primary"
              onClick={() => goProtected("quickJobs", "post")}
            >
              {tr(lang, "postAQuickJob")}
            </button>
          </div>
        )}
      </section>

      {/* F. Available People Section */}
      <section className="home-section">
        <div className="section-header-clean">
          <div>
            <h2>{tr(lang, "availablePeople")}</h2>
            <p>
              {lang === "bn"
                ? "যারা কাজের জন্য তাদের সময়সূচি প্রকাশ করেছেন।"
                : "People currently available for short-term work."}
            </p>
          </div>
          <button
            className="btn btn-outline"
            onClick={() => onNavigate("quickJobs", "people")}
          >
            {tr(lang, "viewAvailablePeople")} <ArrowRight size={16} />
          </button>
        </div>

        {availablePeople.length > 0 ? (
          <div className="cards-three-grid">
            {availablePeople.map((a) => (
              <article className="clean-card" key={a._id}>
                <div className="clean-card-top">
                  <div className="user-row">
                    {a.user?.avatarUrl ? (
                      <img
                        src={a.user.avatarUrl}
                        alt={a.user.name}
                        className="avatar-img"
                      />
                    ) : (
                      <div className="avatar">
                        {a.user?.name?.[0]?.toUpperCase()}
                      </div>
                    )}
                    <div>
                      <strong>{a.user?.name}</strong>
                      <small>
                        {new Date(a.availableDate).toLocaleDateString()}
                      </small>
                    </div>
                  </div>
                  <span className="pill-soft">
                    {a.expectedPaymentBDT > 0
                      ? `৳${a.expectedPaymentBDT}`
                      : tr(lang, "negotiable")}
                  </span>
                </div>
                <p className="card-summary">
                  {(a.skills || []).slice(0, 4).join(" · ") || a.intro}
                </p>
                <div className="meta-list">
                  <span>
                    <MapPin size={15} /> {a.preferredLocation}
                  </span>
                  <span>
                    <Clock size={15} /> {a.startTime} – {a.endTime}
                  </span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-box">
            <p>
              {lang === "bn"
                ? "এখনো কেউ অ্যাভেইলেবিলিটি প্রকাশ করেননি। আপনি কাজের জন্য ফ্রি থাকলে তা প্রকাশ করুন।"
                : "No active availability listings yet. Let people know when you are free to work."}
            </p>
            <button
              className="btn btn-soft"
              onClick={() => goProtected("quickJobs", "availability")}
            >
              {tr(lang, "iAmAvailable")}
            </button>
          </div>
        )}
      </section>

      {/* G. How It Works Section (3 Steps Each) */}
      <section className="home-section">
        <div className="section-header-clean">
          <h2>{tr(lang, "howItWorks")}</h2>
        </div>
        <div className="two-col-grid">
          <div className="how-box">
            <span className="service-badge service-badge-skill">
              <Wallet size={15} /> {tr(lang, "skillExchange")}
            </span>
            <div className="how-steps">
              <div className="how-step">
                <b>1</b>
                <div>
                  <strong>
                    {lang === "bn" ? "একটি স্কিল বেছে নিন" : "Choose a skill"}
                  </strong>
                  <p>
                    {lang === "bn"
                      ? "আপনি কী শিখতে বা শেখাতে চান তা খুঁজুন।"
                      : "Browse what you want to learn or add what you can teach."}
                  </p>
                </div>
              </div>
              <div className="how-step">
                <b>2</b>
                <div>
                  <strong>
                    {lang === "bn"
                      ? "উপযুক্ত মানুষের সাথে যুক্ত হোন"
                      : "Connect with someone"}
                  </strong>
                  <p>
                    {lang === "bn"
                      ? "সুবিধামতো সময়ে শেখার অনুরোধ পাঠান।"
                      : "Send a learning request for an online or safe public session."}
                  </p>
                </div>
              </div>
              <div className="how-step">
                <b>3</b>
                <div>
                  <strong>
                    {lang === "bn"
                      ? "শিখুন ও টাইম ক্রেডিট অর্জন করুন"
                      : "Learn and earn Time Credits by teaching"}
                  </strong>
                  <p>
                    {lang === "bn"
                      ? "১ ঘণ্টা শেখালে ৬০ ক্রেডিট পান এবং তা দিয়ে অন্য স্কিল শিখুন।"
                      : "Both confirm completion: 1 hour taught = 60 Time Credits."}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="how-box">
            <span className="service-badge service-badge-job">
              <CheckCircle2 size={15} /> {tr(lang, "quickJobs")}
            </span>
            <div className="how-steps">
              <div className="how-step">
                <b>1</b>
                <div>
                  <strong>
                    {lang === "bn"
                      ? "কাজ খুঁজুন বা পোস্ট করুন"
                      : "Find or post a job"}
                  </strong>
                  <p>
                    {lang === "bn"
                      ? "নিজের ফ্রি সময় প্রকাশ করুন অথবা একদিনের জব পোস্ট করুন।"
                      : "Publish your availability or post a short-term job with date and pay."}
                  </p>
                </div>
              </div>
              <div className="how-step">
                <b>2</b>
                <div>
                  <strong>
                    {lang === "bn"
                      ? "আবেদন করুন বা কর্মী নির্বাচন করুন"
                      : "Apply or select people"}
                  </strong>
                  <p>
                    {lang === "bn"
                      ? "আগ্রহী কর্মীরা আবেদন করবে এবং পোস্টকারী কর্মী বাছাই করবে।"
                      : "Workers apply and posters shortlist or select the right people."}
                  </p>
                </div>
              </div>
              <div className="how-step">
                <b>3</b>
                <div>
                  <strong>
                    {lang === "bn" ? "কাজ সম্পন্ন করুন" : "Complete the work"}
                  </strong>
                  <p>
                    {lang === "bn"
                      ? "দুই পক্ষ নিশ্চিত করলে কাজ সম্পন্ন হয় এবং রিভিউ দেওয়া যায়।"
                      : "Both confirm completion, mark payment, and leave reviews."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* H. Organization Section */}
      <section className="org-banner-clean">
        <div className="org-banner-copy">
          <span className="pill-eyebrow">
            <Building2 size={14} />{" "}
            {lang === "bn"
              ? "প্রতিষ্ঠান ও ইভেন্ট আয়োজকদের জন্য"
              : "FOR ORGANIZATIONS & TEAMS"}
          </span>
          <h2>{tr(lang, "orgBannerTitle")}</h2>
          <p>{tr(lang, "orgBannerDesc")}</p>
        </div>
        <button
          className="btn btn-primary btn-lg"
          onClick={() => goProtected("quickJobs", "post")}
        >
          {tr(lang, "postAQuickJob")} <ArrowRight size={17} />
        </button>
      </section>
    </div>
  );
}
