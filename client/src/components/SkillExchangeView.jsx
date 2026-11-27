import React, { useEffect, useState } from "react";
import {
  Sparkles,
  Search,
  BookOpen,
  GraduationCap,
  Clock,
  Wallet,
  CheckCircle2,
  X,
  Plus,
  Trash2,
  Edit3,
  Star,
  ShieldAlert,
  Ban,
  ArrowRight,
  ArrowLeft,
  SlidersHorizontal,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { api } from "../api";
import { tr, stLabel } from "../i18n";

const emptyTeach = {
  skillName: "",
  category: "crafting-art",
  experienceLevel: "intermediate",
  description: "",
  teachingMethod: "",
  availableTimes: "",
  mode: "both",
  location: "",
  portfolioUrl: "",
  pricingType: "credits",
  paidRateBDT: "",
};

const emptyLearn = {
  skillName: "",
  category: "crafting-art",
  currentLevel: "beginner",
  preferredMode: "both",
  preferredTimes: "",
  location: "",
  notes: "",
};

export default function SkillExchangeView({
  user,
  lang,
  initialTab = "teachers",
  navParams = {},
  onUserRefresh,
  flash,
  onRequireAuth,
}) {
  const [tab, setTab] = useState(initialTab);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [categories, setCategories] = useState([]);
  const [matches, setMatches] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [walletData, setWalletData] = useState({
    wallet: {},
    transactions: [],
    paidRecords: [],
  });
  const [filters, setFilters] = useState({
    search: "",
    category: navParams?.category || "all",
    mode: "all",
    pricingType: "all",
    location: "",
    level: "all",
  });

  const [teachForm, setTeachForm] = useState(emptyTeach);
  const [editingTeachId, setEditingTeachId] = useState(null);
  const [learnForm, setLearnForm] = useState(emptyLearn);
  const [editingLearnId, setEditingLearnId] = useState(null);

  // Full dedicated Teacher Profile Page state
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [teacherReviews, setTeacherReviews] = useState([]);
  const [booking, setBooking] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    skillId: "",
    mode: "online",
    location: "",
    safePublicLocationConfirmed: false,
    scheduledDate: "",
    startTime: "16:00",
    durationMinutes: 60,
    paymentType: "credits",
    message: "",
  });

  const [reviewModal, setReviewModal] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });
  const [reportModal, setReportModal] = useState(null);
  const [reportForm, setReportForm] = useState({
    reason: "",
    details: "",
    isDispute: false,
  });

  useEffect(() => {
    setTab(initialTab || (user ? "matches" : "teachers"));
    if (navParams?.category) {
      setFilters((f) => ({ ...f, category: navParams.category }));
    }
    if (navParams?.teacherId) {
      openTeacherProfile(navParams.teacherId);
    }
  }, [initialTab, navParams?.category, navParams?.teacherId]);

  const loadAll = async () => {
    try {
      const catRes = await api(
        "/skill-exchange/categories?type=skill_exchange",
      );
      setCategories(catRes.categories || []);

      const qs = new URLSearchParams();
      if (filters.search) qs.set("search", filters.search);
      if (filters.category !== "all") qs.set("category", filters.category);
      if (filters.mode !== "all") qs.set("mode", filters.mode);
      if (filters.pricingType !== "all")
        qs.set("pricingType", filters.pricingType);
      if (filters.level !== "all") qs.set("level", filters.level);
      if (filters.location) qs.set("location", filters.location);

      const teachRes = await api(`/skill-exchange/teachers?${qs.toString()}`);
      setTeachers(teachRes.teachers || []);

      if (user) {
        const [mRes, sRes, cRes] = await Promise.all([
          api("/skill-exchange/matches"),
          api("/skill-exchange/sessions"),
          api("/skill-exchange/credits"),
        ]);
        setMatches(mRes.matches || []);
        setSessions(sRes.sessions || []);
        setWalletData(cRes);
      }
    } catch (e) {
      flash(e.message, true);
    }
  };

  useEffect(() => {
    loadAll();
  }, [
    user?.id,
    filters.category,
    filters.mode,
    filters.pricingType,
    filters.level,
  ]);

  const openTeacherProfile = async (teacherId) => {
    try {
      const res = await api(`/skill-exchange/teachers/${teacherId}`);
      setSelectedTeacher(res.teacher);
      setTeacherReviews(res.reviews || []);
      setBooking(null);
    } catch (e) {
      flash(e.message, true);
    }
  };

  const openBookForm = (teacher, skill) => {
    if (!user) {
      flash(
        lang === "bn"
          ? "অনুরোধ পাঠাতে আগে লগ ইন করুন।"
          : "Please log in first to request a learning session.",
        true,
      );
      if (onRequireAuth) onRequireAuth();
      return;
    }
    const defaultPay =
      skill.pricingType === "free"
        ? "free"
        : skill.pricingType === "paid"
          ? "paid"
          : "credits";
    setBooking({ teacher, skill });
    setBookingForm({
      skillId: skill._id,
      mode: skill.mode === "offline" ? "offline" : "online",
      location: skill.location || teacher.address || "",
      safePublicLocationConfirmed: false,
      scheduledDate: new Date().toISOString().slice(0, 10),
      startTime: "16:00",
      durationMinutes: 60,
      paymentType: defaultPay,
      message: "",
    });
  };

  const saveTeachSkill = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...teachForm,
        availableTimes: String(teachForm.availableTimes)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        paidRateBDT: Number(teachForm.paidRateBDT || 0),
      };
      if (editingTeachId) {
        await api(`/skill-exchange/skills/teach/${editingTeachId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        flash(
          lang === "bn"
            ? "শেখানোর স্কিল আপডেট হয়েছে।"
            : "Teaching skill updated.",
        );
      } else {
        await api("/skill-exchange/skills/teach", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        flash(
          lang === "bn" ? "শেখানোর স্কিল যোগ হয়েছে।" : "Teaching skill added.",
        );
      }
      setTeachForm(emptyTeach);
      setEditingTeachId(null);
      await onUserRefresh();
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const saveLearnSkill = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...learnForm,
        preferredTimes: String(learnForm.preferredTimes)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (editingLearnId) {
        await api(`/skill-exchange/skills/learn/${editingLearnId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        flash(
          lang === "bn"
            ? "শেখার স্কিল আপডেট হয়েছে।"
            : "Learning skill updated.",
        );
      } else {
        await api("/skill-exchange/skills/learn", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        flash(
          lang === "bn" ? "শেখার স্কিল যোগ হয়েছে।" : "Learning skill added.",
        );
      }
      setLearnForm(emptyLearn);
      setEditingLearnId(null);
      await onUserRefresh();
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const submitSessionRequest = async (e) => {
    e.preventDefault();
    try {
      await api("/skill-exchange/sessions", {
        method: "POST",
        body: JSON.stringify({
          teacherId: booking.teacher._id,
          skillId: booking.skill._id,
          ...bookingForm,
          durationMinutes: Number(bookingForm.durationMinutes),
        }),
      });
      setBooking(null);
      setSelectedTeacher(null);
      flash(
        lang === "bn" ? "শেখার অনুরোধ পাঠানো হয়েছে!" : "Learning request sent!",
      );
      await onUserRefresh();
      await loadAll();
      setTab("sessions");
    } catch (e) {
      flash(e.message, true);
    }
  };

  const respondSession = async (id, action) => {
    try {
      await api(`/skill-exchange/sessions/${id}/respond`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      flash(lang === "bn" ? "সেশন আপডেট হয়েছে।" : `Request ${action}ed.`);
      await onUserRefresh();
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const changeSessionStatus = async (id, status) => {
    try {
      await api(`/skill-exchange/sessions/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      flash(lang === "bn" ? "সেশনের অবস্থা আপডেট হয়েছে।" : "Session updated.");
      await onUserRefresh();
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const confirmSessionComplete = async (id) => {
    try {
      await api(`/skill-exchange/sessions/${id}/confirm-completion`, {
        method: "POST",
      });
      flash(lang === "bn" ? "সম্পন্ন নিশ্চিত হয়েছে।" : "Completion confirmed.");
      await onUserRefresh();
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await api(`/skill-exchange/sessions/${reviewModal._id}/review`, {
        method: "POST",
        body: JSON.stringify(reviewForm),
      });
      setReviewModal(null);
      setReviewForm({ rating: 5, comment: "" });
      flash(lang === "bn" ? "রিভিউ জমা হয়েছে।" : "Review submitted.");
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const submitReport = async (e) => {
    e.preventDefault();
    try {
      await api("/safety/reports", {
        method: "POST",
        body: JSON.stringify({
          ...reportForm,
          targetType: reportModal.targetType,
          targetId: reportModal.targetId,
          reportedUser: reportModal.reportedUser,
        }),
      });
      setReportModal(null);
      setReportForm({ reason: "", details: "", isDispute: false });
      flash(lang === "bn" ? "রিপোর্ট জমা হয়েছে।" : "Report submitted.");
    } catch (e) {
      flash(e.message, true);
    }
  };

  const blockUser = async (userId) => {
    try {
      await api(`/safety/block/${userId}`, { method: "POST" });
      setSelectedTeacher(null);
      flash(lang === "bn" ? "ইউজার ব্লক করা হয়েছে।" : "User blocked.");
      await onUserRefresh();
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const catName = (slug) => {
    const found = categories.find((c) => c.slug === slug);
    if (!found) return slug;
    return lang === "bn" ? found.nameBn : found.name;
  };

  const pricingLabel = (s) => {
    if (s.pricingType === "free")
      return lang === "bn" ? "ফ্রি সেশন" : "Free Session";
    if (s.pricingType === "paid") return `৳${s.paidRateBDT}/hr`;
    if (s.pricingType === "credits_and_paid")
      return `${lang === "bn" ? "৬০ ক্রেডিট/ঘণ্টা বা" : "60 Credits/hr or"} ৳${s.paidRateBDT}`;
    return lang === "bn" ? "৬০ টাইম ক্রেডিট / ঘণ্টা" : "60 Time Credits / hr";
  };

  // Dedicated Teacher Profile Page
  if (selectedTeacher) {
    return (
      <div className="narrow-page">
        <button
          className="btn btn-soft"
          style={{ marginBottom: 18 }}
          onClick={() => {
            setSelectedTeacher(null);
            setBooking(null);
          }}
        >
          <ArrowLeft size={16} /> {tr(lang, "back")}
        </button>

        <div className="clean-card" style={{ marginBottom: 20 }}>
          <div className="clean-card-top">
            <div className="user-row">
              {selectedTeacher.avatarUrl ? (
                <img
                  src={selectedTeacher.avatarUrl}
                  alt={selectedTeacher.name}
                  className="avatar-img avatar-lg"
                />
              ) : (
                <div className="avatar avatar-lg">
                  {selectedTeacher.name?.[0]?.toUpperCase()}
                </div>
              )}
              <div>
                <h1 className="detail-title">{selectedTeacher.name}</h1>
                <div className="meta-list" style={{ marginTop: 4 }}>
                  <span>
                    <MapPin size={15} />{" "}
                    {selectedTeacher.address || "Bangladesh"}
                  </span>
                  <span>
                    <Star size={15} /> {selectedTeacher.averageRating || 0} (
                    {selectedTeacher.reviewCount || 0})
                  </span>
                  {selectedTeacher.isVerified && (
                    <span className="pill-soft">
                      {tr(lang, "verifiedBadge")}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {user && String(selectedTeacher._id) !== String(user.id) && (
              <div className="inline-actions">
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() =>
                    setReportModal({
                      targetType: "user",
                      targetId: selectedTeacher._id,
                      reportedUser: selectedTeacher._id,
                    })
                  }
                >
                  <ShieldAlert size={14} /> {tr(lang, "reportBtn")}
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => blockUser(selectedTeacher._id)}
                >
                  <Ban size={14} /> {tr(lang, "blockBtn")}
                </button>
              </div>
            )}
          </div>
          {selectedTeacher.bio && (
            <p className="card-summary" style={{ marginTop: 14 }}>
              {selectedTeacher.bio}
            </p>
          )}
        </div>

        <h2 className="subpage-heading">{tr(lang, "teachSkillsTitle")}</h2>
        <div className="stack-list">
          {(selectedTeacher.teachSkills || []).map((sk) => (
            <div className="clean-card" key={sk._id}>
              <div className="clean-card-top">
                <div>
                  <h3 className="card-title">{sk.skillName}</h3>
                  <small className="muted">
                    {catName(sk.category)} · {sk.experienceLevel} · {sk.mode}
                  </small>
                </div>
                <div className="inline-actions">
                  <span className="pill-soft">{pricingLabel(sk)}</span>
                  <button
                    className="btn btn-primary"
                    onClick={() => openBookForm(selectedTeacher, sk)}
                  >
                    {tr(lang, "requestToLearn")} <ArrowRight size={15} />
                  </button>
                </div>
              </div>
              {sk.description && (
                <p className="card-summary" style={{ marginTop: 10 }}>
                  {sk.description}
                </p>
              )}
              <div className="meta-list" style={{ marginTop: 10 }}>
                {sk.teachingMethod && (
                  <span>
                    {lang === "bn" ? "পদ্ধতি:" : "Method:"} {sk.teachingMethod}
                  </span>
                )}
                {sk.availableTimes?.length > 0 && (
                  <span>
                    <Clock size={14} /> {sk.availableTimes.join(", ")}
                  </span>
                )}
                {sk.location && (
                  <span>
                    <MapPin size={14} /> {sk.location}
                  </span>
                )}
                {sk.portfolioUrl && (
                  <a
                    href={sk.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-link-clean"
                  >
                    <ExternalLink size={14} /> Sample Work
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>

        {booking && (
          <form
            className="clean-card form-grid-clean"
            style={{ marginTop: 22 }}
            onSubmit={submitSessionRequest}
          >
            <div className="span-2 row-between">
              <h3>
                {tr(lang, "requestToLearn")}: {booking.skill.skillName}
              </h3>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => setBooking(null)}
              >
                <X size={15} />
              </button>
            </div>
            <label>
              <span>{tr(lang, "duration")} *</span>
              <select
                value={bookingForm.durationMinutes}
                onChange={(e) =>
                  setBookingForm({
                    ...bookingForm,
                    durationMinutes: Number(e.target.value),
                  })
                }
              >
                <option value={30}>
                  30{" "}
                  {lang === "bn"
                    ? "মিনিট (৩০ ক্রেডিট)"
                    : "minutes (30 Time Credits)"}
                </option>
                <option value={60}>
                  60{" "}
                  {lang === "bn"
                    ? "মিনিট (৬০ ক্রেডিট)"
                    : "minutes (60 Time Credits)"}
                </option>
                <option value={90}>
                  90{" "}
                  {lang === "bn"
                    ? "মিনিট (৯০ ক্রেডিট)"
                    : "minutes (90 Time Credits)"}
                </option>
                <option value={120}>
                  120{" "}
                  {lang === "bn"
                    ? "মিনিট (১২০ ক্রেডিট)"
                    : "minutes (120 Time Credits)"}
                </option>
              </select>
            </label>
            <label>
              <span>{tr(lang, "paymentMethod")} *</span>
              <select
                value={bookingForm.paymentType}
                onChange={(e) =>
                  setBookingForm({
                    ...bookingForm,
                    paymentType: e.target.value,
                  })
                }
              >
                {booking.skill.pricingType === "free" && (
                  <option value="free">
                    {lang === "bn" ? "ফ্রি সেশন" : "Free Session"}
                  </option>
                )}
                {["credits", "credits_and_paid"].includes(
                  booking.skill.pricingType,
                ) && (
                  <option value="credits">
                    {lang === "bn"
                      ? `টাইম ক্রেডিট (${bookingForm.durationMinutes} ক্রেডিট)`
                      : `Time Credits (${bookingForm.durationMinutes} credits)`}
                  </option>
                )}
                {["paid", "credits_and_paid"].includes(
                  booking.skill.pricingType,
                ) && (
                  <option value="paid">
                    {lang === "bn" ? "পেইড সেশন" : "Paid"} (৳
                    {Math.round(
                      (booking.skill.paidRateBDT || 0) *
                        (bookingForm.durationMinutes / 60),
                    )}
                    )
                  </option>
                )}
              </select>
            </label>
            <label>
              <span>{tr(lang, "workDate")} *</span>
              <input
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={bookingForm.scheduledDate}
                onChange={(e) =>
                  setBookingForm({
                    ...bookingForm,
                    scheduledDate: e.target.value,
                  })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "startTime")} *</span>
              <input
                type="time"
                required
                value={bookingForm.startTime}
                onChange={(e) =>
                  setBookingForm({ ...bookingForm, startTime: e.target.value })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "mode")} *</span>
              <select
                value={bookingForm.mode}
                onChange={(e) =>
                  setBookingForm({ ...bookingForm, mode: e.target.value })
                }
              >
                {booking.skill.mode !== "offline" && (
                  <option value="online">Online</option>
                )}
                {booking.skill.mode !== "online" && (
                  <option value="offline">Offline / In-person</option>
                )}
              </select>
            </label>
            {bookingForm.mode === "offline" && (
              <>
                <label>
                  <span>{tr(lang, "location")} *</span>
                  <input
                    required
                    value={bookingForm.location}
                    onChange={(e) =>
                      setBookingForm({
                        ...bookingForm,
                        location: e.target.value,
                      })
                    }
                    placeholder="e.g. Public library, university campus"
                  />
                </label>
                <label className="span-2 check-clean">
                  <input
                    type="checkbox"
                    required
                    checked={bookingForm.safePublicLocationConfirmed}
                    onChange={(e) =>
                      setBookingForm({
                        ...bookingForm,
                        safePublicLocationConfirmed: e.target.checked,
                      })
                    }
                  />
                  <span>{tr(lang, "publicSafetyCheck")}</span>
                </label>
              </>
            )}
            <label className="span-2">
              <span>
                {lang === "bn"
                  ? "আপনি কী শিখতে চান (সংক্ষেপে)"
                  : "Short note for the teacher"}
              </span>
              <textarea
                rows="3"
                value={bookingForm.message}
                onChange={(e) =>
                  setBookingForm({ ...bookingForm, message: e.target.value })
                }
                placeholder={
                  lang === "bn"
                    ? "আপনার শেখার লক্ষ্য লিখুন..."
                    : "Share what you hope to learn..."
                }
              />
            </label>
            <div className="span-2 inline-actions">
              <button className="btn btn-primary">
                {tr(lang, "requestToLearn")}
              </button>
              <button
                type="button"
                className="btn btn-soft"
                onClick={() => setBooking(null)}
              >
                {tr(lang, "cancel")}
              </button>
            </div>
          </form>
        )}

        {teacherReviews.length > 0 && (
          <div style={{ marginTop: 24 }}>
            <h2 className="subpage-heading">
              {lang === "bn" ? "শিক্ষার্থীদের রিভিউ" : "Reviews"}
            </h2>
            <div className="stack-list">
              {teacherReviews.map((rv) => (
                <div className="clean-card" key={rv._id}>
                  <div className="row-between">
                    <strong>{rv.reviewer?.name}</strong>
                    <span>★ {rv.rating}</span>
                  </div>
                  <p className="card-summary">{rv.comment}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="page-wrap">
      <div className="page-head-clean">
        <div>
          <h1>{tr(lang, "skillExchange")}</h1>
          <p>
            {tr(lang, "creditRuleTitle")} · {tr(lang, "creditRuleSub")}
          </p>
        </div>
        {user && (
          <button className="pill-wallet" onClick={() => setTab("credits")}>
            <Wallet size={16} /> {tr(lang, "creditBalance")}:{" "}
            <strong>
              {walletData.wallet?.creditBalance ?? user.creditBalance ?? 0}
            </strong>
          </button>
        )}
      </div>

      <div className="tabs-clean">
        <button
          className={`tab-pill ${tab === "teachers" ? "active" : ""}`}
          onClick={() => setTab("teachers")}
        >
          <Search size={15} /> {tr(lang, "allTeachers")}
        </button>
        {user && (
          <button
            className={`tab-pill ${tab === "matches" ? "active" : ""}`}
            onClick={() => setTab("matches")}
          >
            <Sparkles size={15} /> {tr(lang, "mutualMatches")}
          </button>
        )}
        {user && (
          <button
            className={`tab-pill ${tab === "skills" ? "active" : ""}`}
            onClick={() => setTab("skills")}
          >
            <GraduationCap size={15} /> {tr(lang, "mySkills")}
          </button>
        )}
        {user && (
          <button
            className={`tab-pill ${tab === "sessions" ? "active" : ""}`}
            onClick={() => setTab("sessions")}
          >
            <Clock size={15} /> {tr(lang, "mySessions")}
          </button>
        )}
        {user && (
          <button
            className={`tab-pill ${tab === "credits" ? "active" : ""}`}
            onClick={() => setTab("credits")}
          >
            <Wallet size={15} /> {tr(lang, "creditsWallet")}
          </button>
        )}
      </div>

      {tab === "teachers" && (
        <div>
          <div className="search-bar-clean">
            <div className="search-input-wrap">
              <Search size={18} />
              <input
                placeholder={
                  lang === "bn"
                    ? "স্কিল বা শিক্ষকের নাম দিয়ে খুঁজুন..."
                    : "Search by skill or teacher name..."
                }
                value={filters.search}
                onChange={(e) =>
                  setFilters({ ...filters, search: e.target.value })
                }
                onKeyDown={(e) => e.key === "Enter" && loadAll()}
              />
            </div>
            <select
              value={filters.category}
              onChange={(e) =>
                setFilters({ ...filters, category: e.target.value })
              }
            >
              <option value="all">
                {lang === "bn" ? "সব ক্যাটাগরি" : "All categories"}
              </option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {lang === "bn" ? c.nameBn : c.name}
                </option>
              ))}
            </select>
            <button className="btn btn-primary" onClick={loadAll}>
              {lang === "bn" ? "খুঁজুন" : "Search"}
            </button>
            <button
              className="btn btn-outline"
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              <SlidersHorizontal size={15} />{" "}
              {showAdvanced ? tr(lang, "hideFilters") : tr(lang, "moreFilters")}
            </button>
          </div>

          {showAdvanced && (
            <div className="advanced-filter-box">
              <select
                value={filters.mode}
                onChange={(e) =>
                  setFilters({ ...filters, mode: e.target.value })
                }
              >
                <option value="all">
                  {lang === "bn" ? "অনলাইন বা সরাসরি" : "Online or In-Person"}
                </option>
                <option value="online">Online</option>
                <option value="offline">In-Person / Offline</option>
              </select>
              <select
                value={filters.pricingType}
                onChange={(e) =>
                  setFilters({ ...filters, pricingType: e.target.value })
                }
              >
                <option value="all">
                  {lang === "bn" ? "সব সেশন ধরন" : "All Session Options"}
                </option>
                <option value="free">Free</option>
                <option value="credits">Time Credits</option>
                <option value="paid">Paid</option>
                <option value="credits_and_paid">Credits &amp; Paid</option>
              </select>
              <select
                value={filters.level}
                onChange={(e) =>
                  setFilters({ ...filters, level: e.target.value })
                }
              >
                <option value="all">
                  {lang === "bn" ? "সব অভিজ্ঞতা স্তর" : "All Levels"}
                </option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="expert">Expert</option>
              </select>
              <input
                placeholder={tr(lang, "location")}
                value={filters.location}
                onChange={(e) =>
                  setFilters({ ...filters, location: e.target.value })
                }
              />
            </div>
          )}

          {teachers.length ? (
            <div className="cards-three-grid">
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
                    {t.matchedSkills
                      .map((s) => `${s.skillName} (${pricingLabel(s)})`)
                      .join(" · ")}
                  </p>
                  <button
                    className="btn btn-primary btn-full"
                    onClick={() => openTeacherProfile(t._id)}
                  >
                    {tr(lang, "requestToLearn")} <ArrowRight size={15} />
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-box">
              <BookOpen size={30} />
              <p>{tr(lang, "noData")}</p>
            </div>
          )}
        </div>
      )}

      {tab === "matches" && user && (
        <div>
          {!(user.learnSkills || []).length ? (
            <div className="empty-box">
              <Sparkles size={28} />
              <h3>
                {lang === "bn"
                  ? "প্রথমে আপনি কী শিখতে চান তা যোগ করুন"
                  : "Tell us what you want to learn first"}
              </h3>
              <p>
                {lang === "bn"
                  ? "আপনি কী শিখতে ও শেখাতে পারেন তা যোগ করলে মিউচুয়াল ম্যাচ এখানে দেখাবে।"
                  : "Add skills you want to learn and teach so we can find mutual matches for you."}
              </p>
              <button
                className="btn btn-primary"
                onClick={() => setTab("skills")}
              >
                {tr(lang, "addLearnSkill")}
              </button>
            </div>
          ) : matches.length ? (
            <div className="cards-three-grid">
              {matches.map((m) => (
                <article className="clean-card" key={m.teacher._id}>
                  <div className="clean-card-top">
                    <span
                      className={`pill-soft ${m.isMutualMatch ? "pill-green" : ""}`}
                    >
                      {m.isMutualMatch
                        ? tr(lang, "mutualBadge")
                        : `${m.matchScore}% Match`}
                    </span>
                    <span>★ {m.teacher.averageRating || 0}</span>
                  </div>
                  <h3 className="card-title">{m.teacher.name}</h3>
                  <p className="card-summary">
                    <strong>{lang === "bn" ? "শেখাবেন:" : "Can teach:"}</strong>{" "}
                    {m.theyTeachMe.map((s) => s.skillName).join(", ")}
                    {m.iTeachThem.length > 0 && (
                      <>
                        <br />
                        <strong>
                          {lang === "bn" ? "শিখতে চান:" : "Wants to learn:"}
                        </strong>{" "}
                        {m.iTeachThem.map((s) => s.skillName).join(", ")}
                      </>
                    )}
                  </p>
                  <button
                    className="btn btn-primary btn-full"
                    onClick={() => openTeacherProfile(m.teacher._id)}
                  >
                    {tr(lang, "requestToLearn")} <ArrowRight size={15} />
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-box">
              <p>
                {lang === "bn"
                  ? "এখনো মিউচুয়াল ম্যাচ পাওয়া যায়নি। সব শিক্ষক ব্রাউজ করুন।"
                  : "No mutual matches found yet. Explore all available teachers."}
              </p>
              <button
                className="btn btn-outline"
                onClick={() => setTab("teachers")}
              >
                {tr(lang, "allTeachers")}
              </button>
            </div>
          )}
        </div>
      )}

      {tab === "skills" && user && (
        <div className="two-col-grid">
          <div className="clean-card">
            <h2 className="subpage-heading">{tr(lang, "teachSkillsTitle")}</h2>
            <form onSubmit={saveTeachSkill} className="form-grid-clean">
              <label>
                <span>{tr(lang, "skillName")} *</span>
                <input
                  required
                  value={teachForm.skillName}
                  onChange={(e) =>
                    setTeachForm({ ...teachForm, skillName: e.target.value })
                  }
                  placeholder="e.g. Graphic Design, Calligraphy"
                />
              </label>
              <label>
                <span>{tr(lang, "category")} *</span>
                <select
                  value={teachForm.category}
                  onChange={(e) =>
                    setTeachForm({ ...teachForm, category: e.target.value })
                  }
                >
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {lang === "bn" ? c.nameBn : c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>{tr(lang, "experienceLevel")}</span>
                <select
                  value={teachForm.experienceLevel}
                  onChange={(e) =>
                    setTeachForm({
                      ...teachForm,
                      experienceLevel: e.target.value,
                    })
                  }
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="expert">Expert</option>
                </select>
              </label>
              <label>
                <span>{tr(lang, "mode")}</span>
                <select
                  value={teachForm.mode}
                  onChange={(e) =>
                    setTeachForm({ ...teachForm, mode: e.target.value })
                  }
                >
                  <option value="both">Online &amp; In-Person</option>
                  <option value="online">Online</option>
                  <option value="offline">In-Person</option>
                </select>
              </label>
              <label>
                <span>{tr(lang, "pricingOption")}</span>
                <select
                  value={teachForm.pricingType}
                  onChange={(e) =>
                    setTeachForm({ ...teachForm, pricingType: e.target.value })
                  }
                >
                  <option value="credits">Time Credits</option>
                  <option value="free">Free</option>
                  <option value="paid">Paid</option>
                  <option value="credits_and_paid">Time Credits or Paid</option>
                </select>
              </label>
              {["paid", "credits_and_paid"].includes(teachForm.pricingType) && (
                <label>
                  <span>{tr(lang, "paidRate")} *</span>
                  <input
                    type="number"
                    min="1"
                    required
                    value={teachForm.paidRateBDT}
                    onChange={(e) =>
                      setTeachForm({
                        ...teachForm,
                        paidRateBDT: e.target.value,
                      })
                    }
                    placeholder="500"
                  />
                </label>
              )}
              <label>
                <span>{tr(lang, "availableTime")}</span>
                <input
                  value={teachForm.availableTimes}
                  onChange={(e) =>
                    setTeachForm({
                      ...teachForm,
                      availableTimes: e.target.value,
                    })
                  }
                  placeholder="Fri 4-6pm, Sat 10-12am"
                />
              </label>
              <label>
                <span>{tr(lang, "location")}</span>
                <input
                  value={teachForm.location}
                  onChange={(e) =>
                    setTeachForm({ ...teachForm, location: e.target.value })
                  }
                  placeholder="Dhaka / Online"
                />
              </label>
              <label className="span-2">
                <span>{tr(lang, "teachingMethod")}</span>
                <input
                  value={teachForm.teachingMethod}
                  onChange={(e) =>
                    setTeachForm({
                      ...teachForm,
                      teachingMethod: e.target.value,
                    })
                  }
                  placeholder="Live video or hands-on practice"
                />
              </label>
              <label className="span-2">
                <span>{tr(lang, "portfolioUrl")}</span>
                <input
                  value={teachForm.portfolioUrl}
                  onChange={(e) =>
                    setTeachForm({ ...teachForm, portfolioUrl: e.target.value })
                  }
                  placeholder="https://..."
                />
              </label>
              <label className="span-2">
                <span>
                  {lang === "bn" ? "সংক্ষিপ্ত বিবরণ" : "Short Description"}
                </span>
                <textarea
                  rows="2"
                  value={teachForm.description}
                  onChange={(e) =>
                    setTeachForm({ ...teachForm, description: e.target.value })
                  }
                  placeholder="Explain what learners will gain..."
                />
              </label>
              <div className="span-2 inline-actions">
                <button className="btn btn-primary">
                  <Plus size={15} />{" "}
                  {editingTeachId
                    ? tr(lang, "save")
                    : tr(lang, "addTeachSkill")}
                </button>
                {editingTeachId && (
                  <button
                    type="button"
                    className="btn btn-soft"
                    onClick={() => {
                      setEditingTeachId(null);
                      setTeachForm(emptyTeach);
                    }}
                  >
                    {tr(lang, "cancel")}
                  </button>
                )}
              </div>
            </form>

            <div className="stack-list" style={{ marginTop: 18 }}>
              {(user.teachSkills || []).map((s) => (
                <div className="item-row-card" key={s._id}>
                  <div>
                    <strong>{s.skillName}</strong>
                    <small>
                      {catName(s.category)} · {pricingLabel(s)}
                    </small>
                  </div>
                  <div className="inline-actions">
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={() => {
                        setEditingTeachId(s._id);
                        setTeachForm({
                          ...s,
                          availableTimes: (s.availableTimes || []).join(", "),
                        });
                      }}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={async () => {
                        await api(`/skill-exchange/skills/teach/${s._id}`, {
                          method: "DELETE",
                        });
                        await onUserRefresh();
                        await loadAll();
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="clean-card">
            <h2 className="subpage-heading">{tr(lang, "learnSkillsTitle")}</h2>
            <form onSubmit={saveLearnSkill} className="form-grid-clean">
              <label>
                <span>{tr(lang, "skillName")} *</span>
                <input
                  required
                  value={learnForm.skillName}
                  onChange={(e) =>
                    setLearnForm({ ...learnForm, skillName: e.target.value })
                  }
                  placeholder="e.g. English Speaking, Crafting"
                />
              </label>
              <label>
                <span>{tr(lang, "category")} *</span>
                <select
                  value={learnForm.category}
                  onChange={(e) =>
                    setLearnForm({ ...learnForm, category: e.target.value })
                  }
                >
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {lang === "bn" ? c.nameBn : c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>
                  {lang === "bn" ? "বর্তমান অবস্থা" : "Current Level"}
                </span>
                <select
                  value={learnForm.currentLevel}
                  onChange={(e) =>
                    setLearnForm({ ...learnForm, currentLevel: e.target.value })
                  }
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </label>
              <label>
                <span>{tr(lang, "mode")}</span>
                <select
                  value={learnForm.preferredMode}
                  onChange={(e) =>
                    setLearnForm({
                      ...learnForm,
                      preferredMode: e.target.value,
                    })
                  }
                >
                  <option value="both">Online &amp; In-Person</option>
                  <option value="online">Online</option>
                  <option value="offline">In-Person</option>
                </select>
              </label>
              <label>
                <span>{tr(lang, "preferredTime")}</span>
                <input
                  value={learnForm.preferredTimes}
                  onChange={(e) =>
                    setLearnForm({
                      ...learnForm,
                      preferredTimes: e.target.value,
                    })
                  }
                  placeholder="Weekends, Evenings"
                />
              </label>
              <label>
                <span>{tr(lang, "location")}</span>
                <input
                  value={learnForm.location}
                  onChange={(e) =>
                    setLearnForm({ ...learnForm, location: e.target.value })
                  }
                  placeholder="Chattogram / Online"
                />
              </label>
              <label className="span-2">
                <span>{lang === "bn" ? "নোট" : "Notes"}</span>
                <textarea
                  rows="2"
                  value={learnForm.notes}
                  onChange={(e) =>
                    setLearnForm({ ...learnForm, notes: e.target.value })
                  }
                />
              </label>
              <div className="span-2 inline-actions">
                <button className="btn btn-primary">
                  <Plus size={15} />{" "}
                  {editingLearnId
                    ? tr(lang, "save")
                    : tr(lang, "addLearnSkill")}
                </button>
                {editingLearnId && (
                  <button
                    type="button"
                    className="btn btn-soft"
                    onClick={() => {
                      setEditingLearnId(null);
                      setLearnForm(emptyLearn);
                    }}
                  >
                    {tr(lang, "cancel")}
                  </button>
                )}
              </div>
            </form>

            <div className="stack-list" style={{ marginTop: 18 }}>
              {(user.learnSkills || []).map((s) => (
                <div className="item-row-card" key={s._id}>
                  <div>
                    <strong>{s.skillName}</strong>
                    <small>
                      {catName(s.category)} · {s.currentLevel} ·{" "}
                      {s.preferredMode}
                    </small>
                  </div>
                  <div className="inline-actions">
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={() => {
                        setEditingLearnId(s._id);
                        setLearnForm({
                          ...s,
                          preferredTimes: (s.preferredTimes || []).join(", "),
                        });
                      }}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={async () => {
                        await api(`/skill-exchange/skills/learn/${s._id}`, {
                          method: "DELETE",
                        });
                        await onUserRefresh();
                        await loadAll();
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "sessions" && user && (
        <div className="stack-list">
          {sessions.length ? (
            sessions.map((s) => {
              const isTeacher = String(s.teacher?._id) === String(user.id);
              const other = isTeacher ? s.learner : s.teacher;
              const myConfirmed = isTeacher
                ? s.teacherConfirmed
                : s.learnerConfirmed;
              const displayStatus =
                s.status === "accepted"
                  ? lang === "bn"
                    ? "আসন্ন"
                    : "Upcoming"
                  : stLabel(lang, s.status);
              return (
                <div className="clean-card" key={s._id}>
                  <div className="clean-card-top">
                    <div>
                      <h3 className="card-title">{s.skillName}</h3>
                      <small className="muted">
                        {isTeacher
                          ? lang === "bn"
                            ? `শিক্ষার্থী: ${other?.name}`
                            : `Learner: ${other?.name}`
                          : lang === "bn"
                            ? `শিক্ষক: ${other?.name}`
                            : `Teacher: ${other?.name}`}
                        {" · "}
                        {new Date(s.scheduledDate).toLocaleDateString()}{" "}
                        {s.startTime} ({s.durationMinutes} min)
                        {" · "}
                        {s.paymentType === "credits"
                          ? `${s.creditsAmount} Credits`
                          : s.paymentType === "paid"
                            ? `৳${s.paidAmountBDT}`
                            : "Free"}
                      </small>
                    </div>
                    <span className={`status status-${s.status}`}>
                      {displayStatus}
                    </span>
                  </div>
                  {s.message && (
                    <p className="card-summary" style={{ marginTop: 8 }}>
                      {s.message}
                    </p>
                  )}
                  <div className="inline-actions" style={{ marginTop: 12 }}>
                    {isTeacher && s.status === "requested" && (
                      <>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => respondSession(s._id, "accept")}
                        >
                          {tr(lang, "acceptBtn")}
                        </button>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => respondSession(s._id, "reject")}
                        >
                          {tr(lang, "rejectBtn")}
                        </button>
                      </>
                    )}
                    {["requested", "accepted"].includes(s.status) && (
                      <button
                        className="btn btn-soft btn-sm"
                        onClick={() => changeSessionStatus(s._id, "cancelled")}
                      >
                        {tr(lang, "cancel")}
                      </button>
                    )}
                    {["accepted", "in_progress"].includes(s.status) &&
                      !myConfirmed && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => confirmSessionComplete(s._id)}
                        >
                          <CheckCircle2 size={14} />{" "}
                          {tr(lang, "confirmCompletion")}
                        </button>
                      )}
                    {["accepted", "in_progress"].includes(s.status) &&
                      myConfirmed && (
                        <span className="pill-soft">
                          {tr(lang, "waitingOtherConfirm")}
                        </span>
                      )}
                    {s.status === "completed" && (
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => setReviewModal(s)}
                      >
                        <Star size={14} /> {tr(lang, "submitReview")}
                      </button>
                    )}
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={() =>
                        setReportModal({
                          targetType: "session",
                          targetId: s._id,
                          reportedUser: other?._id,
                        })
                      }
                    >
                      <ShieldAlert size={14} /> {tr(lang, "reportBtn")}
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="empty-box">
              <p>{tr(lang, "noData")}</p>
            </div>
          )}
        </div>
      )}

      {tab === "credits" && user && (
        <div>
          <div className="info-banner-clean">
            <Clock size={20} />
            <div>
              <strong>{tr(lang, "creditRuleTitle")}</strong>
              <p>{tr(lang, "creditRuleSub")}</p>
            </div>
          </div>

          <div className="summary-four-grid">
            <div className="clean-card">
              <small>{tr(lang, "creditBalance")}</small>
              <strong className="big-num">
                {walletData.wallet?.creditBalance ?? 0}
              </strong>
            </div>
            <div className="clean-card">
              <small>{tr(lang, "earnedCredits")}</small>
              <strong className="big-num">
                {walletData.wallet?.earnedCredits ?? 0}
              </strong>
            </div>
            <div className="clean-card">
              <small>{tr(lang, "spentCredits")}</small>
              <strong className="big-num">
                {walletData.wallet?.spentCredits ?? 0}
              </strong>
            </div>
            <div className="clean-card">
              <small>{tr(lang, "pendingCredits")}</small>
              <strong className="big-num">
                {walletData.wallet?.pendingCredits ?? 0}
              </strong>
            </div>
          </div>

          <div className="two-col-grid" style={{ marginTop: 20 }}>
            <div className="clean-card">
              <h3 className="card-title">{tr(lang, "creditHistory")}</h3>
              <div className="stack-list" style={{ marginTop: 12 }}>
                {(walletData.transactions || []).length ? (
                  walletData.transactions.map((tx) => (
                    <div className="item-row-card" key={tx._id}>
                      <div>
                        <strong>
                          {lang === "bn" && tx.descriptionBn
                            ? tx.descriptionBn
                            : tx.description}
                        </strong>
                        <small>
                          {new Date(tx.createdAt).toLocaleDateString()} ·
                          Balance: {tx.balanceAfter}
                        </small>
                      </div>
                      <span
                        className={
                          ["earned", "refund", "welcome_bonus"].includes(
                            tx.type,
                          )
                            ? "pill-soft pill-green"
                            : "pill-soft"
                        }
                      >
                        {["earned", "refund", "welcome_bonus"].includes(tx.type)
                          ? `+${tx.amount}`
                          : `-${tx.amount}`}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="muted">{tr(lang, "noData")}</p>
                )}
              </div>
            </div>

            <div className="clean-card">
              <h3 className="card-title">{tr(lang, "paidHistory")}</h3>
              <div className="stack-list" style={{ marginTop: 12 }}>
                {(walletData.paidRecords || []).length ? (
                  walletData.paidRecords.map((p) => (
                    <div className="item-row-card" key={p._id}>
                      <div>
                        <strong>{p.note || "Paid learning"}</strong>
                        <small>
                          {p.payer?.name} → {p.payee?.name}
                        </small>
                      </div>
                      <strong>৳{p.grossAmount}</strong>
                    </div>
                  ))
                ) : (
                  <p className="muted">{tr(lang, "noData")}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {reviewModal && (
        <div className="modal-backdrop">
          <form className="modal-card form-grid-clean" onSubmit={submitReview}>
            <div className="modal-head span-2">
              <h3>{tr(lang, "submitReview")}</h3>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => setReviewModal(null)}
              >
                <X size={16} />
              </button>
            </div>
            <label className="span-2">
              <span>Rating</span>
              <select
                value={reviewForm.rating}
                onChange={(e) =>
                  setReviewForm({
                    ...reviewForm,
                    rating: Number(e.target.value),
                  })
                }
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} Stars
                  </option>
                ))}
              </select>
            </label>
            <label className="span-2">
              <span>Comment</span>
              <textarea
                rows="3"
                value={reviewForm.comment}
                onChange={(e) =>
                  setReviewForm({ ...reviewForm, comment: e.target.value })
                }
              />
            </label>
            <button className="btn btn-primary span-2">
              {tr(lang, "submitReview")}
            </button>
          </form>
        </div>
      )}

      {reportModal && (
        <div className="modal-backdrop">
          <form className="modal-card form-grid-clean" onSubmit={submitReport}>
            <div className="modal-head span-2">
              <h3>{tr(lang, "reportBtn")}</h3>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => setReportModal(null)}
              >
                <X size={16} />
              </button>
            </div>
            <label className="span-2">
              <span>Reason *</span>
              <input
                required
                value={reportForm.reason}
                onChange={(e) =>
                  setReportForm({ ...reportForm, reason: e.target.value })
                }
                placeholder="No-show, dispute, unsafe behavior..."
              />
            </label>
            <label className="span-2">
              <span>Details</span>
              <textarea
                rows="3"
                value={reportForm.details}
                onChange={(e) =>
                  setReportForm({ ...reportForm, details: e.target.value })
                }
              />
            </label>
            <label className="span-2 check-clean">
              <input
                type="checkbox"
                checked={reportForm.isDispute}
                onChange={(e) =>
                  setReportForm({ ...reportForm, isDispute: e.target.checked })
                }
              />{" "}
              <span>Mark as credit/session dispute</span>
            </label>
            <button className="btn btn-primary span-2">
              {tr(lang, "reportBtn")}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
