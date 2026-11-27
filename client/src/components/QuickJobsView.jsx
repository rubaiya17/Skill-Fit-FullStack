import React, { useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  Clock,
  MapPin,
  Users,
  Search,
  Plus,
  X,
  Star,
  ShieldAlert,
  Pause,
  Play,
  Trash2,
  Sparkles,
  Edit3,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  SlidersHorizontal,
} from "lucide-react";
import { api } from "../api";
import { tr, stLabel } from "../i18n";

const emptyAvail = {
  availableDate: "",
  startTime: "09:00",
  endTime: "17:00",
  preferredCategories: [],
  skills: "",
  preferredLocation: "",
  expectedPaymentBDT: "",
  isNegotiable: true,
  intro: "",
  mode: "offline",
  isVisible: true,
};

const emptyJob = {
  title: "",
  category: "event-assistant",
  description: "",
  workersNeeded: 1,
  workDate: "",
  startTime: "09:00",
  endTime: "17:00",
  location: "",
  mode: "offline",
  safePublicLocation: true,
  paymentAmountBDT: "",
  isNegotiable: false,
  requiredSkills: "",
  experienceRequired: "",
  applicationDeadline: "",
  contactInstructions: "",
  minAge: 18,
  isMinorSafe: false,
  status: "published",
};

export default function QuickJobsView({
  user,
  lang,
  initialTab = "browse",
  navParams = {},
  flash,
  onRequireAuth,
}) {
  const isOrg = user?.role === "organization";
  const isIndividual = user && !isOrg && user.role !== "admin";

  const [tab, setTab] = useState(initialTab);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [categories, setCategories] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [myJobs, setMyJobs] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [myAvails, setMyAvails] = useState([]);
  const [people, setPeople] = useState([]);
  const [myApps, setMyApps] = useState([]);

  const [filters, setFilters] = useState({
    search: "",
    category: "all",
    location: "",
    date: "",
    mode: "all",
  });
  const [availForm, setAvailForm] = useState(emptyAvail);
  const [editingAvailId, setEditingAvailId] = useState(null);
  const [jobForm, setJobForm] = useState(emptyJob);

  // Full Job Details page state
  const [selectedJobData, setSelectedJobData] = useState(null);
  const [applyForm, setApplyForm] = useState({
    message: "",
    expectedPaymentBDT: "",
  });
  const [matchingPeople, setMatchingPeople] = useState(null);
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });
  const [reportModal, setReportModal] = useState(null);
  const [reportForm, setReportForm] = useState({
    reason: "",
    details: "",
    isDispute: false,
  });

  useEffect(() => {
    setTab(initialTab);
    if (navParams?.jobId) {
      openJob(navParams.jobId);
    } else {
      setSelectedJobData(null);
    }
  }, [initialTab, navParams?.jobId]);

  const loadAll = async () => {
    try {
      const catRes = await api("/skill-exchange/categories?type=quick_job");
      setCategories(catRes.categories || []);

      const qs = new URLSearchParams();
      if (filters.search) qs.set("search", filters.search);
      if (filters.category !== "all") qs.set("category", filters.category);
      if (filters.location) qs.set("location", filters.location);
      if (filters.date) qs.set("date", filters.date);
      if (filters.mode !== "all") qs.set("mode", filters.mode);

      const [jobsRes, peopleRes] = await Promise.all([
        api(`/quick-jobs?${qs.toString()}`),
        api(`/quick-jobs/availability/search?${qs.toString()}`),
      ]);
      setJobs(jobsRes.jobs || []);
      setPeople(peopleRes.availabilities || []);

      if (user) {
        const mineRes = await api("/quick-jobs?mine=true");
        setMyJobs(mineRes.jobs || []);

        if (isIndividual) {
          const [recRes, availRes, appRes] = await Promise.all([
            api("/quick-jobs/recommendations"),
            api("/quick-jobs/availability/mine"),
            api("/quick-jobs/applications/mine"),
          ]);
          setRecommendations(recRes.recommendations || []);
          setMyAvails(availRes.availabilities || []);
          setMyApps(appRes.applications || []);
        }
      }
    } catch (e) {
      flash(e.message, true);
    }
  };

  useEffect(() => {
    loadAll();
  }, [user?.id, filters.category, filters.mode, filters.date]);

  const catName = (slug) => {
    const found = categories.find((c) => c.slug === slug);
    if (!found) return slug;
    return lang === "bn" ? found.nameBn : found.name;
  };

  const openJob = async (jobId) => {
    try {
      const res = await api(`/quick-jobs/${jobId}`);
      setSelectedJobData(res);
      setMatchingPeople(null);
    } catch (e) {
      flash(e.message, true);
    }
  };

  const saveAvailability = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...availForm,
        skills: String(availForm.skills)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        expectedPaymentBDT: Number(availForm.expectedPaymentBDT || 0),
      };
      if (editingAvailId) {
        await api(`/quick-jobs/availability/${editingAvailId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        flash(lang === "bn" ? "সময়সূচি আপডেট হয়েছে।" : "Availability updated.");
      } else {
        await api("/quick-jobs/availability", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        flash(
          lang === "bn"
            ? "আপনার সময়সূচি প্রকাশিত হয়েছে।"
            : "Your availability is now live.",
        );
      }
      setAvailForm(emptyAvail);
      setEditingAvailId(null);
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const toggleAvailStatus = async (item) => {
    try {
      const next = item.status === "active" ? "paused" : "active";
      await api(`/quick-jobs/availability/${item._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const toggleAvailVisibility = async (item) => {
    try {
      await api(`/quick-jobs/availability/${item._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isVisible: !item.isVisible }),
      });
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const deleteAvailability = async (id) => {
    try {
      await api(`/quick-jobs/availability/${id}`, { method: "DELETE" });
      flash(lang === "bn" ? "মুছে ফেলা হয়েছে।" : "Availability removed.");
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const createQuickJob = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...jobForm,
        workersNeeded: Number(jobForm.workersNeeded || 1),
        paymentAmountBDT: Number(jobForm.paymentAmountBDT || 0),
        requiredSkills: String(jobForm.requiredSkills)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      await api("/quick-jobs", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setJobForm(emptyJob);
      flash(
        lang === "bn" ? "কুইক জব সফলভাবে পোস্ট হয়েছে!" : "Quick job posted!",
      );
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const applyForJob = async (e) => {
    e.preventDefault();
    if (!user) {
      flash(
        lang === "bn"
          ? "আবেদন করতে আগে লগ ইন করুন।"
          : "Please log in first to apply.",
        true,
      );
      if (onRequireAuth) onRequireAuth();
      return;
    }
    try {
      await api(`/quick-jobs/${selectedJobData.job._id}/apply`, {
        method: "POST",
        body: JSON.stringify({
          message: applyForm.message,
          expectedPaymentBDT: applyForm.expectedPaymentBDT
            ? Number(applyForm.expectedPaymentBDT)
            : undefined,
        }),
      });
      setApplyForm({ message: "", expectedPaymentBDT: "" });
      flash(lang === "bn" ? "আবেদন জমা হয়েছে!" : "Application submitted!");
      await openJob(selectedJobData.job._id);
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const updateAppStatus = async (appId, status, refreshJobId) => {
    try {
      await api(`/quick-jobs/applications/${appId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      flash(lang === "bn" ? "আবেদন আপডেট হয়েছে।" : `Application ${status}.`);
      if (refreshJobId) await openJob(refreshJobId);
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const confirmSelectedJob = async (appId) => {
    try {
      await api(`/quick-jobs/applications/${appId}/confirm`, {
        method: "POST",
      });
      flash(lang === "bn" ? "কাজটি নিশ্চিত করা হয়েছে!" : "Job confirmed!");
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const updateJobStatus = async (jobId, status) => {
    try {
      await api(`/quick-jobs/${jobId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      flash(
        lang === "bn" ? "জব স্ট্যাটাস আপডেট হয়েছে।" : "Job status updated.",
      );
      if (selectedJobData?.job?._id === jobId) await openJob(jobId);
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const workerCompleteApp = async (appId) => {
    try {
      await api(`/quick-jobs/applications/${appId}/complete`, {
        method: "POST",
      });
      flash(
        lang === "bn" ? "কাজ সম্পন্ন নিশ্চিত হয়েছে।" : "Completion confirmed.",
      );
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const updatePaymentStatus = async (appId, paymentStatus, jobId) => {
    try {
      await api(`/quick-jobs/applications/${appId}/payment`, {
        method: "PATCH",
        body: JSON.stringify({ paymentStatus }),
      });
      flash(
        lang === "bn"
          ? "পেমেন্ট স্ট্যাটাস আপডেট হয়েছে।"
          : "Payment status updated.",
      );
      if (jobId) await openJob(jobId);
    } catch (e) {
      flash(e.message, true);
    }
  };

  const featureJob = async (jobId) => {
    try {
      await api(`/monetization/quick-jobs/${jobId}/feature`, {
        method: "POST",
      });
      flash(
        lang === "bn" ? "জবটি ফিচার্ড লিস্টে যুক্ত হয়েছে।" : "Job featured.",
      );
      await loadAll();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const loadMatchingPeople = async (jobId) => {
    try {
      const res = await api(`/quick-jobs/${jobId}/matching-people`);
      setMatchingPeople(res.matches || []);
    } catch (e) {
      flash(e.message, true);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await api(`/quick-jobs/${reviewModal.jobId}/review`, {
        method: "POST",
        body: JSON.stringify({
          revieweeId: reviewModal.revieweeId,
          ...reviewForm,
        }),
      });
      setReviewModal(null);
      setReviewForm({ rating: 5, comment: "" });
      flash(lang === "bn" ? "রিভিউ জমা হয়েছে।" : "Review submitted.");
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

  const renderJobCard = (j, badgeText = null) => (
    <article className="clean-card" key={j._id}>
      <div className="clean-card-top">
        <span className="pill-soft">{catName(j.category)}</span>
        <strong className="price-tag">
          {j.paymentAmountBDT > 0
            ? `৳${Number(j.paymentAmountBDT).toLocaleString("en-BD")}`
            : tr(lang, "negotiable")}
        </strong>
      </div>
      <h3 className="card-title">{j.title}</h3>
      <p className="card-summary">
        {j.poster?.organizationProfile?.orgName ||
          j.poster?.name ||
          "Skill Fit Member"}
      </p>
      <div className="meta-list">
        <span>
          <MapPin size={15} /> {j.location}
        </span>
        <span>
          <CalendarDays size={15} /> {new Date(j.workDate).toLocaleDateString()}
        </span>
        <span>
          <Clock size={15} /> {j.startTime} – {j.endTime}
        </span>
        <span>
          <Users size={15} /> {j.selectedWorkers?.length || 0}/{j.workersNeeded}{" "}
          {lang === "bn" ? "জন" : "people"}
        </span>
      </div>
      {badgeText && (
        <div style={{ marginTop: 8 }}>
          <span className="pill-soft pill-green">{badgeText}</span>
        </div>
      )}
      <div className="inline-actions" style={{ marginTop: 14 }}>
        <button
          className="btn btn-primary btn-full"
          onClick={() => openJob(j._id)}
        >
          {tr(lang, "applyForJob")} <ArrowRight size={15} />
        </button>
      </div>
    </article>
  );

  // Dedicated Full Job Details Page
  if (selectedJobData) {
    const job = selectedJobData.job;
    const isPoster = user && String(job.poster?._id) === String(user.id);
    return (
      <div className="narrow-page">
        <button
          className="btn btn-soft"
          style={{ marginBottom: 18 }}
          onClick={() => setSelectedJobData(null)}
        >
          <ArrowLeft size={16} /> {tr(lang, "back")}
        </button>

        <div className="clean-card">
          <div className="clean-card-top">
            <span className="pill-soft">{catName(job.category)}</span>
            <span className={`status status-${job.status}`}>
              {stLabel(lang, job.status)}
            </span>
          </div>
          <h1 className="detail-title" style={{ marginTop: 12 }}>
            {job.title}
          </h1>
          <p className="muted">
            {lang === "bn" ? "পোস্টকারী:" : "Posted by:"}{" "}
            <strong>
              {job.poster?.organizationProfile?.orgName || job.poster?.name}
            </strong>
            {job.poster?.isVerified && ` · ${tr(lang, "verifiedBadge")}`}
          </p>

          <p
            className="card-summary"
            style={{ marginTop: 16, whiteSpace: "pre-wrap" }}
          >
            {job.description}
          </p>

          <div className="detail-info-grid">
            <div>
              <small>{tr(lang, "location")}</small>
              <strong>{job.location}</strong>
            </div>
            <div>
              <small>{tr(lang, "workDate")}</small>
              <strong>{new Date(job.workDate).toLocaleDateString()}</strong>
            </div>
            <div>
              <small>
                {tr(lang, "startTime")} – {tr(lang, "endTime")}
              </small>
              <strong>
                {job.startTime} – {job.endTime}
              </strong>
            </div>
            <div>
              <small>{tr(lang, "paymentBDT")}</small>
              <strong>
                {job.paymentAmountBDT
                  ? `৳${job.paymentAmountBDT}`
                  : tr(lang, "negotiable")}
                {job.isNegotiable ? ` (${tr(lang, "negotiable")})` : ""}
              </strong>
            </div>
            <div>
              <small>{tr(lang, "workersNeeded")}</small>
              <strong>
                {job.selectedWorkers?.length || 0} / {job.workersNeeded}
              </strong>
            </div>
            <div>
              <small>{tr(lang, "deadline")}</small>
              <strong>
                {new Date(job.applicationDeadline).toLocaleDateString()}
              </strong>
            </div>
          </div>

          {job.requiredSkills?.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <small className="muted">
                {lang === "bn" ? "প্রয়োজনীয় দক্ষতা:" : "Required Skills:"}
              </small>
              <div className="skill-chips-grid" style={{ marginTop: 8 }}>
                {job.requiredSkills.map((s) => (
                  <span className="pill-soft" key={s}>
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {job.contactInstructions && (
            <div className="info-banner-clean" style={{ marginTop: 16 }}>
              <div>
                <strong>{tr(lang, "contactInstructions")}</strong>
                <p>{job.contactInstructions}</p>
              </div>
            </div>
          )}
        </div>

        {isPoster ? (
          <div className="clean-card" style={{ marginTop: 20 }}>
            <div className="row-between" style={{ marginBottom: 14 }}>
              <h3>
                {lang === "bn"
                  ? `আবেদনকারীগণ (${selectedJobData.applications.length})`
                  : `Applicants (${selectedJobData.applications.length})`}
              </h3>
              <div className="inline-actions">
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => loadMatchingPeople(job._id)}
                >
                  <Users size={14} />{" "}
                  {lang === "bn"
                    ? "ম্যাচিং প্রস্তুত কর্মী দেখুন"
                    : "Find Matching People"}
                </button>
                {["published", "filled", "in_progress"].includes(
                  job.status,
                ) && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => updateJobStatus(job._id, "completed")}
                  >
                    <CheckCircle2 size={14} />{" "}
                    {lang === "bn" ? "কাজ সম্পন্ন হয়েছে" : "Mark Work Done"}
                  </button>
                )}
              </div>
            </div>

            {matchingPeople && (
              <div
                className="info-banner-clean"
                style={{ display: "block", marginBottom: 16 }}
              >
                <strong>
                  {lang === "bn"
                    ? "এই কাজের সাথে মিলে যাওয়া কর্মীরা:"
                    : "Available people matching this date, time & location:"}
                </strong>
                {matchingPeople.length ? (
                  matchingPeople.map((m) => (
                    <p key={m.availability._id} style={{ marginTop: 6 }}>
                      {m.availability.user?.name} ({m.matchScore}% Match) ·{" "}
                      {m.availability.startTime}–{m.availability.endTime} ·{" "}
                      {m.availability.preferredLocation}
                    </p>
                  ))
                ) : (
                  <p>{tr(lang, "noData")}</p>
                )}
              </div>
            )}

            <div className="stack-list">
              {selectedJobData.applications.length ? (
                selectedJobData.applications.map((ap) => (
                  <div
                    className="item-row-card"
                    key={ap._id}
                    style={{ alignItems: "flex-start" }}
                  >
                    <div>
                      <strong>
                        {ap.applicant?.name} (★{" "}
                        {ap.applicant?.averageRating || 0})
                      </strong>
                      <small>
                        {ap.message || "No message"}{" "}
                        {ap.expectedPaymentBDT
                          ? `· Expected: ৳${ap.expectedPaymentBDT}`
                          : ""}
                      </small>
                      <small>
                        Worker confirmed: {ap.workerConfirmedJob ? "Yes" : "No"}{" "}
                        · Payment: {ap.paymentStatus}
                      </small>
                    </div>
                    <div className="inline-actions">
                      <span className={`status status-${ap.status}`}>
                        {stLabel(lang, ap.status)}
                      </span>
                      {["pending", "viewed"].includes(ap.status) && (
                        <button
                          className="btn btn-soft btn-sm"
                          onClick={() =>
                            updateAppStatus(ap._id, "shortlisted", job._id)
                          }
                        >
                          {tr(lang, "shortlistBtn")}
                        </button>
                      )}
                      {["pending", "viewed", "shortlisted"].includes(
                        ap.status,
                      ) && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() =>
                            updateAppStatus(ap._id, "accepted", job._id)
                          }
                        >
                          {tr(lang, "acceptBtn")}
                        </button>
                      )}
                      {["pending", "viewed", "shortlisted"].includes(
                        ap.status,
                      ) && (
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            updateAppStatus(ap._id, "rejected", job._id)
                          }
                        >
                          {tr(lang, "rejectBtn")}
                        </button>
                      )}
                      {["accepted", "completed"].includes(ap.status) &&
                        ap.paymentStatus !== "marked_paid" && (
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              updatePaymentStatus(
                                ap._id,
                                "marked_paid",
                                job._id,
                              )
                            }
                          >
                            {tr(lang, "markPaidBtn")}
                          </button>
                        )}
                      {ap.status === "completed" && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() =>
                            setReviewModal({
                              jobId: job._id,
                              revieweeId: ap.applicant._id,
                            })
                          }
                        >
                          {tr(lang, "submitReview")}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="muted">{tr(lang, "noData")}</p>
              )}
            </div>
          </div>
        ) : (
          <div className="clean-card" style={{ marginTop: 20 }}>
            {selectedJobData.myApplication ? (
              <div className="info-banner-clean">
                <div>
                  <strong>
                    {lang === "bn"
                      ? "আপনার আবেদনের অবস্থা:"
                      : "Your Application Status:"}{" "}
                    {stLabel(lang, selectedJobData.myApplication.status)}
                  </strong>
                  <p>
                    {lang === "bn"
                      ? '"আমার আবেদনসমূহ" ট্যাব থেকে পরবর্তী ধাপ দেখুন।'
                      : "Manage confirmation or completion from My Applications."}
                  </p>
                </div>
              </div>
            ) : (
              (!user || isIndividual) &&
              job.status === "published" && (
                <form className="form-grid-clean" onSubmit={applyForJob}>
                  <h3 className="span-2">{tr(lang, "applyForJob")}</h3>
                  <label className="span-2">
                    <span>
                      {lang === "bn"
                        ? "আপনার অভিজ্ঞতা বা বার্তা"
                        : "Short message for the poster"}
                    </span>
                    <textarea
                      rows="3"
                      value={applyForm.message}
                      onChange={(e) =>
                        setApplyForm({ ...applyForm, message: e.target.value })
                      }
                      placeholder={
                        lang === "bn"
                          ? "আপনি কেন এই কাজের জন্য উপযুক্ত তা লিখুন..."
                          : "Tell them about your relevant experience..."
                      }
                    />
                  </label>
                  <label className="span-2">
                    <span>
                      {lang === "bn"
                        ? "প্রত্যাশিত সম্মানি (টাকা, ঐচ্ছিক)"
                        : "Expected Payment (BDT, optional)"}
                    </span>
                    <input
                      type="number"
                      min="0"
                      value={applyForm.expectedPaymentBDT}
                      onChange={(e) =>
                        setApplyForm({
                          ...applyForm,
                          expectedPaymentBDT: e.target.value,
                        })
                      }
                      placeholder="1200"
                    />
                  </label>
                  <button className="btn btn-primary btn-lg span-2">
                    {tr(lang, "applyForJob")}
                  </button>
                </form>
              )
            )}
            {user && (
              <button
                className="btn btn-soft btn-sm"
                style={{ marginTop: 14 }}
                onClick={() =>
                  setReportModal({
                    targetType: "quick_job",
                    targetId: job._id,
                    reportedUser: job.poster?._id,
                  })
                }
              >
                <ShieldAlert size={14} /> {tr(lang, "reportBtn")}
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="page-wrap">
      <div className="page-head-clean">
        <div>
          <h1>{tr(lang, "quickJobs")}</h1>
          <p>{tr(lang, "jobCardDesc")}</p>
        </div>
      </div>

      <div className="tabs-clean">
        <button
          className={`tab-pill ${tab === "browse" ? "active" : ""}`}
          onClick={() => setTab("browse")}
        >
          <Search size={15} /> {tr(lang, "browseJobs")}
        </button>
        {isIndividual && (
          <button
            className={`tab-pill ${tab === "recommended" ? "active" : ""}`}
            onClick={() => setTab("recommended")}
          >
            <Sparkles size={15} /> {tr(lang, "recommendedJobs")}
          </button>
        )}
        {isIndividual && (
          <button
            className={`tab-pill ${tab === "availability" ? "active" : ""}`}
            onClick={() => setTab("availability")}
          >
            <Clock size={15} /> {tr(lang, "iAmAvailable")}
          </button>
        )}
        <button
          className={`tab-pill ${tab === "people" ? "active" : ""}`}
          onClick={() => setTab("people")}
        >
          <Users size={15} /> {tr(lang, "availablePeople")}
        </button>
        {user && user.role !== "admin" && (
          <button
            className={`tab-pill ${tab === "post" ? "active" : ""}`}
            onClick={() => setTab("post")}
          >
            <Plus size={15} /> {tr(lang, "iNeedSomeone")}
          </button>
        )}
        {isIndividual && (
          <button
            className={`tab-pill ${tab === "applications" ? "active" : ""}`}
            onClick={() => setTab("applications")}
          >
            <BriefcaseBusiness size={15} /> {tr(lang, "myApplications")}
          </button>
        )}
      </div>

      {(tab === "browse" || tab === "people") && (
        <div>
          <div className="search-bar-clean">
            <div className="search-input-wrap">
              <Search size={18} />
              <input
                placeholder={tr(lang, "searchPlaceholder")}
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
              onClick={() => setShowMoreFilters(!showMoreFilters)}
            >
              <SlidersHorizontal size={15} />{" "}
              {showMoreFilters
                ? tr(lang, "hideFilters")
                : tr(lang, "moreFilters")}
            </button>
          </div>
          {showMoreFilters && (
            <div className="advanced-filter-box">
              <input
                type="date"
                value={filters.date}
                onChange={(e) =>
                  setFilters({ ...filters, date: e.target.value })
                }
              />
              <input
                placeholder={tr(lang, "location")}
                value={filters.location}
                onChange={(e) =>
                  setFilters({ ...filters, location: e.target.value })
                }
              />
              <select
                value={filters.mode}
                onChange={(e) =>
                  setFilters({ ...filters, mode: e.target.value })
                }
              >
                <option value="all">Online or In-Person</option>
                <option value="offline">In-Person / Offline</option>
                <option value="online">Online</option>
              </select>
            </div>
          )}
        </div>
      )}

      {tab === "browse" &&
        (jobs.length ? (
          <div className="cards-three-grid">
            {jobs.map((j) => renderJobCard(j))}
          </div>
        ) : (
          <div className="empty-box">
            <BriefcaseBusiness size={30} />
            <p>{tr(lang, "noData")}</p>
          </div>
        ))}

      {tab === "recommended" &&
        isIndividual &&
        (recommendations.length ? (
          <div className="cards-three-grid">
            {recommendations.map((r) =>
              renderJobCard(r.job, `${r.matchScore}% Match`),
            )}
          </div>
        ) : (
          <div className="empty-box">
            <Sparkles size={28} />
            <p>
              {lang === "bn"
                ? "আপনার কাজের সময়সূচি প্রকাশ করলে এখানে উপযুক্ত জব দেখাবে।"
                : "Publish when you are available to see jobs matched for you."}
            </p>
            <button
              className="btn btn-primary"
              onClick={() => setTab("availability")}
            >
              {tr(lang, "iAmAvailable")}
            </button>
          </div>
        ))}

      {tab === "people" &&
        (people.length ? (
          <div className="cards-three-grid">
            {people.map((a) => (
              <article className="clean-card" key={a._id}>
                <div className="clean-card-top">
                  <div className="user-row">
                    <div className="avatar">
                      {a.user?.name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <strong>{a.user?.name}</strong>
                      <small>
                        {new Date(a.availableDate).toLocaleDateString()} · ★{" "}
                        {a.user?.averageRating || 0}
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
                  {a.intro || (a.skills || []).join(", ")}
                </p>
                <div className="meta-list">
                  <span>
                    <Clock size={14} /> {a.startTime} – {a.endTime}
                  </span>
                  <span>
                    <MapPin size={14} /> {a.preferredLocation}
                  </span>
                </div>
                <button
                  className="btn btn-outline btn-full"
                  style={{ marginTop: 14 }}
                  onClick={() => (user ? setTab("post") : onRequireAuth?.())}
                >
                  {tr(lang, "postAQuickJob")} <ArrowRight size={14} />
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-box">
            <Users size={30} />
            <p>{tr(lang, "noData")}</p>
          </div>
        ))}

      {tab === "availability" && isIndividual && (
        <div className="two-col-grid">
          <form
            className="clean-card form-grid-clean"
            onSubmit={saveAvailability}
          >
            <div className="span-2">
              <h2>{tr(lang, "availHeadline")}</h2>
              <p className="muted">
                {lang === "bn"
                  ? "তারিখ ও সময় নির্ধারণ করুন; কাজের তারিখ শেষ হলে এটি স্বয়ংক্রিয়ভাবে বন্ধ হয়ে যাবে।"
                  : "Entries expire automatically after the selected date."}
              </p>
            </div>
            <label>
              <span>{tr(lang, "workDate")} *</span>
              <input
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={availForm.availableDate}
                onChange={(e) =>
                  setAvailForm({ ...availForm, availableDate: e.target.value })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "location")} *</span>
              <input
                required
                value={availForm.preferredLocation}
                onChange={(e) =>
                  setAvailForm({
                    ...availForm,
                    preferredLocation: e.target.value,
                  })
                }
                placeholder="e.g. Dhanmondi, Dhaka"
              />
            </label>
            <label>
              <span>{tr(lang, "startTime")} *</span>
              <input
                type="time"
                required
                value={availForm.startTime}
                onChange={(e) =>
                  setAvailForm({ ...availForm, startTime: e.target.value })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "endTime")} *</span>
              <input
                type="time"
                required
                value={availForm.endTime}
                onChange={(e) =>
                  setAvailForm({ ...availForm, endTime: e.target.value })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "paymentBDT")}</span>
              <input
                type="number"
                min="0"
                value={availForm.expectedPaymentBDT}
                onChange={(e) =>
                  setAvailForm({
                    ...availForm,
                    expectedPaymentBDT: e.target.value,
                  })
                }
                placeholder="e.g. 1000"
              />
            </label>
            <label>
              <span>{tr(lang, "mode")}</span>
              <select
                value={availForm.mode}
                onChange={(e) =>
                  setAvailForm({ ...availForm, mode: e.target.value })
                }
              >
                <option value="offline">In-Person / Offline</option>
                <option value="online">Online</option>
                <option value="both">Both</option>
              </select>
            </label>
            <label className="span-2">
              <span>Skills (comma separated)</span>
              <input
                value={availForm.skills}
                onChange={(e) =>
                  setAvailForm({ ...availForm, skills: e.target.value })
                }
                placeholder="Event support, Photography helper, Data entry"
              />
            </label>
            <label className="span-2">
              <span>Preferred Job Types</span>
              <div className="check-grid">
                {categories.map((c) => (
                  <label className="check-clean" key={c.slug}>
                    <input
                      type="checkbox"
                      checked={availForm.preferredCategories.includes(c.slug)}
                      onChange={(e) =>
                        setAvailForm({
                          ...availForm,
                          preferredCategories: e.target.checked
                            ? [...availForm.preferredCategories, c.slug]
                            : availForm.preferredCategories.filter(
                                (x) => x !== c.slug,
                              ),
                        })
                      }
                    />
                    <span>{lang === "bn" ? c.nameBn : c.name}</span>
                  </label>
                ))}
              </div>
            </label>
            <label className="span-2">
              <span>Short Introduction</span>
              <textarea
                rows="2"
                value={availForm.intro}
                onChange={(e) =>
                  setAvailForm({ ...availForm, intro: e.target.value })
                }
                placeholder="Briefly describe what temporary work you do well..."
              />
            </label>
            <label className="check-clean">
              <input
                type="checkbox"
                checked={availForm.isNegotiable}
                onChange={(e) =>
                  setAvailForm({ ...availForm, isNegotiable: e.target.checked })
                }
              />{" "}
              <span>{tr(lang, "negotiable")}</span>
            </label>
            <label className="check-clean">
              <input
                type="checkbox"
                checked={availForm.isVisible}
                onChange={(e) =>
                  setAvailForm({ ...availForm, isVisible: e.target.checked })
                }
              />{" "}
              <span>Show in public search</span>
            </label>
            <div className="span-2 inline-actions">
              <button className="btn btn-primary">
                {editingAvailId
                  ? tr(lang, "save")
                  : tr(lang, "publishAvailability")}
              </button>
              {editingAvailId && (
                <button
                  type="button"
                  className="btn btn-soft"
                  onClick={() => {
                    setEditingAvailId(null);
                    setAvailForm(emptyAvail);
                  }}
                >
                  {tr(lang, "cancel")}
                </button>
              )}
            </div>
          </form>

          <div className="clean-card">
            <h3>{tr(lang, "myAvailability")}</h3>
            <div className="stack-list" style={{ marginTop: 14 }}>
              {myAvails.length ? (
                myAvails.map((a) => (
                  <div
                    className="item-row-card"
                    key={a._id}
                    style={{ alignItems: "flex-start" }}
                  >
                    <div>
                      <strong>
                        {new Date(a.availableDate).toLocaleDateString()} ·{" "}
                        {a.startTime}–{a.endTime}
                      </strong>
                      <small>
                        {a.preferredLocation} ·{" "}
                        {a.isVisible ? "Visible" : "Hidden"} ·{" "}
                        <span className={`status status-${a.status}`}>
                          {stLabel(lang, a.status)}
                        </span>
                      </small>
                    </div>
                    <div className="inline-actions">
                      {a.status !== "expired" && (
                        <>
                          <button
                            className="btn btn-soft btn-sm"
                            onClick={() => toggleAvailStatus(a)}
                          >
                            {a.status === "active" ? (
                              <Pause size={13} />
                            ) : (
                              <Play size={13} />
                            )}
                          </button>
                          <button
                            className="btn btn-soft btn-sm"
                            onClick={() => toggleAvailVisibility(a)}
                          >
                            {a.isVisible ? "Hide" : "Show"}
                          </button>
                        </>
                      )}
                      <button
                        className="btn btn-soft btn-sm"
                        onClick={() => {
                          setEditingAvailId(a._id);
                          setAvailForm({
                            ...a,
                            availableDate: a.availableDate.slice(0, 10),
                            skills: (a.skills || []).join(", "),
                          });
                        }}
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        className="btn btn-soft btn-sm"
                        onClick={() => deleteAvailability(a._id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="muted">{tr(lang, "noData")}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "post" && user && (
        <div className="two-col-grid">
          <form
            className="clean-card form-grid-clean"
            onSubmit={createQuickJob}
          >
            <div className="span-2">
              <h2>{tr(lang, "postJobHeadline")}</h2>
              <p className="muted">
                {lang === "bn"
                  ? "সহজ তথ্য দিন—প্রস্তুত কর্মীরা স্বয়ংক্রিয়ভাবে নোটিফিকেশন পাবেন।"
                  : "Matching available people are notified automatically when you publish."}
              </p>
            </div>
            <label className="span-2">
              <span>Job Title *</span>
              <input
                required
                value={jobForm.title}
                onChange={(e) =>
                  setJobForm({ ...jobForm, title: e.target.value })
                }
                placeholder="e.g. Need 3 Event Assistants tomorrow"
              />
            </label>
            <label>
              <span>{tr(lang, "category")} *</span>
              <select
                value={jobForm.category}
                onChange={(e) =>
                  setJobForm({ ...jobForm, category: e.target.value })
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
              <span>{tr(lang, "workersNeeded")} *</span>
              <input
                type="number"
                min="1"
                max="100"
                required
                value={jobForm.workersNeeded}
                onChange={(e) =>
                  setJobForm({ ...jobForm, workersNeeded: e.target.value })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "workDate")} *</span>
              <input
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={jobForm.workDate}
                onChange={(e) =>
                  setJobForm({ ...jobForm, workDate: e.target.value })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "deadline")} *</span>
              <input
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={jobForm.applicationDeadline}
                onChange={(e) =>
                  setJobForm({
                    ...jobForm,
                    applicationDeadline: e.target.value,
                  })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "startTime")} *</span>
              <input
                type="time"
                required
                value={jobForm.startTime}
                onChange={(e) =>
                  setJobForm({ ...jobForm, startTime: e.target.value })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "endTime")} *</span>
              <input
                type="time"
                required
                value={jobForm.endTime}
                onChange={(e) =>
                  setJobForm({ ...jobForm, endTime: e.target.value })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "location")} *</span>
              <input
                required
                value={jobForm.location}
                onChange={(e) =>
                  setJobForm({ ...jobForm, location: e.target.value })
                }
                placeholder="e.g. GEC Circle, Chattogram"
              />
            </label>
            <label>
              <span>{tr(lang, "paymentBDT")}</span>
              <input
                type="number"
                min="0"
                value={jobForm.paymentAmountBDT}
                onChange={(e) =>
                  setJobForm({ ...jobForm, paymentAmountBDT: e.target.value })
                }
                placeholder="1200"
              />
            </label>
            <label className="span-2">
              <span>Job Description *</span>
              <textarea
                required
                rows="3"
                value={jobForm.description}
                onChange={(e) =>
                  setJobForm({ ...jobForm, description: e.target.value })
                }
                placeholder="Explain the tasks, dress code, or what workers should bring..."
              />
            </label>
            <label>
              <span>Required Skills</span>
              <input
                value={jobForm.requiredSkills}
                onChange={(e) =>
                  setJobForm({ ...jobForm, requiredSkills: e.target.value })
                }
                placeholder="Communication, Event setup"
              />
            </label>
            <label>
              <span>Publish Option</span>
              <select
                value={jobForm.status}
                onChange={(e) =>
                  setJobForm({ ...jobForm, status: e.target.value })
                }
              >
                <option value="published">Publish Now</option>
                <option value="draft">Save as Draft</option>
              </select>
            </label>
            <label className="span-2">
              <span>{tr(lang, "contactInstructions")}</span>
              <input
                value={jobForm.contactInstructions}
                onChange={(e) =>
                  setJobForm({
                    ...jobForm,
                    contactInstructions: e.target.value,
                  })
                }
                placeholder="Apply through Skill Fit; selected workers receive confirmation details."
              />
            </label>
            <label className="check-clean">
              <input
                type="checkbox"
                checked={jobForm.isNegotiable}
                onChange={(e) =>
                  setJobForm({ ...jobForm, isNegotiable: e.target.checked })
                }
              />{" "}
              <span>{tr(lang, "negotiable")}</span>
            </label>
            <label className="check-clean">
              <input
                type="checkbox"
                checked={jobForm.isMinorSafe}
                onChange={(e) =>
                  setJobForm({
                    ...jobForm,
                    isMinorSafe: e.target.checked,
                    minAge: e.target.checked ? 16 : 18,
                  })
                }
              />{" "}
              <span>{tr(lang, "minorSafeLabel")}</span>
            </label>
            <button className="btn btn-primary btn-lg span-2">
              {tr(lang, "postQuickJob")}
            </button>
          </form>

          <div className="clean-card">
            <h3>{tr(lang, "myPostedJobs")}</h3>
            <div className="stack-list" style={{ marginTop: 14 }}>
              {myJobs.length ? (
                myJobs.map((j) => (
                  <div
                    className="item-row-card"
                    key={j._id}
                    style={{ alignItems: "flex-start" }}
                  >
                    <div>
                      <strong>{j.title}</strong>
                      <small>
                        {new Date(j.workDate).toLocaleDateString()} ·{" "}
                        {j.selectedWorkers?.length || 0}/{j.workersNeeded}{" "}
                        selected ·{" "}
                        <span className={`status status-${j.status}`}>
                          {stLabel(lang, j.status)}
                        </span>
                      </small>
                    </div>
                    <div className="inline-actions">
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => openJob(j._id)}
                      >
                        Manage
                      </button>
                      {j.status === "draft" && (
                        <button
                          className="btn btn-soft btn-sm"
                          onClick={() => updateJobStatus(j._id, "published")}
                        >
                          Publish
                        </button>
                      )}
                      {!j.isFeatured && j.status === "published" && (
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => featureJob(j._id)}
                        >
                          {tr(lang, "featureJobBtn")}
                        </button>
                      )}
                      {["draft", "published", "filled"].includes(j.status) && (
                        <button
                          className="btn btn-soft btn-sm"
                          onClick={() => updateJobStatus(j._id, "cancelled")}
                        >
                          {tr(lang, "cancel")}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="muted">{tr(lang, "noData")}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "applications" && isIndividual && (
        <div className="stack-list">
          {myApps.length ? (
            myApps.map((a) => (
              <div className="clean-card" key={a._id}>
                <div className="clean-card-top">
                  <div>
                    <h3 className="card-title">
                      {a.job?.title || "Quick Job"}
                    </h3>
                    <small className="muted">
                      {a.job
                        ? `${new Date(a.job.workDate).toLocaleDateString()} · ${a.job.startTime}–${a.job.endTime} · ${a.job.location}`
                        : ""}{" "}
                      · Pay: {a.paymentStatus}
                    </small>
                  </div>
                  <span className={`status status-${a.status}`}>
                    {stLabel(lang, a.status)}
                  </span>
                </div>
                <div className="inline-actions" style={{ marginTop: 12 }}>
                  {a.status === "accepted" && !a.workerConfirmedJob && (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => confirmSelectedJob(a._id)}
                    >
                      {tr(lang, "confirmJobBtn")}
                    </button>
                  )}
                  {a.status === "accepted" &&
                    a.workerConfirmedJob &&
                    !a.workerConfirmedCompleted && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => workerCompleteApp(a._id)}
                      >
                        {tr(lang, "confirmCompletion")}
                      </button>
                    )}
                  {["pending", "viewed", "shortlisted", "accepted"].includes(
                    a.status,
                  ) && (
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={() => updateAppStatus(a._id, "withdrawn")}
                    >
                      {tr(lang, "withdrawBtn")}
                    </button>
                  )}
                  {a.status === "completed" && a.job && (
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        setReviewModal({
                          jobId: a.job._id,
                          revieweeId: a.job.poster?._id || a.job.poster,
                        })
                      }
                    >
                      <Star size={14} /> {tr(lang, "submitReview")}
                    </button>
                  )}
                  {a.job && (
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={() =>
                        setReportModal({
                          targetType: "quick_job",
                          targetId: a.job._id,
                          reportedUser: a.job.poster?._id || a.job.poster,
                        })
                      }
                    >
                      <ShieldAlert size={14} /> {tr(lang, "reportBtn")}
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="empty-box">
              <p>{tr(lang, "noData")}</p>
            </div>
          )}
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
              <span>Mark as work/payment dispute</span>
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
