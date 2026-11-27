import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Ban,
  Building2,
  CheckCircle2,
  Plus,
  Trash2,
  Wallet,
  Users,
  ArrowRight,
} from "lucide-react";
import { api } from "../api";
import { tr, stLabel } from "../i18n";

export default function AdminSafetyView({
  user,
  lang,
  mode = "safety",
  onUserRefresh,
  flash,
  onNavigate,
}) {
  const [reports, setReports] = useState([]);
  const [blocked, setBlocked] = useState([]);
  const [orgJobs, setOrgJobs] = useState([]);
  const [reportForm, setReportForm] = useState({
    targetType: "user",
    targetId: "",
    reason: "",
    details: "",
    isDispute: false,
  });

  const [orgForm, setOrgForm] = useState({
    orgName: user?.organizationProfile?.orgName || "",
    orgType: user?.organizationProfile?.orgType || "",
    logoUrl: user?.organizationProfile?.logoUrl || "",
    description: user?.organizationProfile?.description || "",
    contactEmail: user?.organizationProfile?.contactEmail || "",
    contactPhone: user?.organizationProfile?.contactPhone || "",
    website: user?.organizationProfile?.website || "",
    location: user?.organizationProfile?.location || "",
    representativeName: user?.organizationProfile?.representativeName || "",
    representativeRole: user?.organizationProfile?.representativeRole || "",
  });

  const [adminTab, setAdminTab] = useState("verifications");
  const [overview, setOverview] = useState({});
  const [verifications, setVerifications] = useState([]);
  const [categories, setCategories] = useState([]);
  const [adminReports, setAdminReports] = useState([]);
  const [adminJobs, setAdminJobs] = useState([]);
  const [creditLogs, setCreditLogs] = useState([]);
  const [catForm, setCatForm] = useState({
    name: "",
    nameBn: "",
    type: "quick_job",
    minAge: 18,
  });

  const loadData = async () => {
    if (!user) return;
    try {
      if (mode === "safety") {
        const [rRes, bRes] = await Promise.all([
          api("/safety/reports/mine"),
          api("/safety/blocked"),
        ]);
        setReports(rRes.reports || []);
        setBlocked(bRes.blockedUsers || []);
      } else if (mode === "org") {
        const jRes = await api("/quick-jobs?mine=true");
        setOrgJobs(jRes.jobs || []);
      } else if (mode === "admin" && user.role === "admin") {
        const [ov, ver, cat, rep, jobs, creds] = await Promise.all([
          api("/admin/overview"),
          api("/admin/verifications"),
          api("/admin/categories"),
          api("/admin/reports"),
          api("/admin/quick-jobs"),
          api("/admin/credit-transactions"),
        ]);
        setOverview(ov.stats || {});
        setVerifications(ver.users || []);
        setCategories(cat.categories || []);
        setAdminReports(rep.reports || []);
        setAdminJobs(jobs.jobs || []);
        setCreditLogs(creds.transactions || []);
      }
    } catch (e) {
      flash(e.message, true);
    }
  };

  useEffect(() => {
    loadData();
  }, [mode, user?.id]);

  const requestVerification = async () => {
    try {
      await api("/auth/request-verification", {
        method: "POST",
        body: JSON.stringify({ notes: "Requested via dashboard" }),
      });
      flash(
        lang === "bn"
          ? "ভেরিফিকেশনের আবেদন পাঠানো হয়েছে।"
          : "Verification request submitted.",
      );
      await onUserRefresh();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const saveOrgProfile = async (e) => {
    e.preventDefault();
    try {
      await api("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ organizationProfile: orgForm }),
      });
      flash(
        lang === "bn"
          ? "প্রতিষ্ঠানের তথ্য সেভ হয়েছে।"
          : "Organization profile saved.",
      );
      await onUserRefresh();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const chooseOrgPlan = async (plan) => {
    try {
      await api("/monetization/org-subscription", {
        method: "POST",
        body: JSON.stringify({ plan }),
      });
      flash(`Plan updated to ${plan}.`);
      await onUserRefresh();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const submitSafetyReport = async (e) => {
    e.preventDefault();
    try {
      await api("/safety/reports", {
        method: "POST",
        body: JSON.stringify({
          ...reportForm,
          targetId: reportForm.targetId || user.id,
        }),
      });
      setReportForm({
        targetType: "user",
        targetId: "",
        reason: "",
        details: "",
        isDispute: false,
      });
      flash(lang === "bn" ? "রিপোর্ট জমা হয়েছে।" : "Report submitted.");
      await loadData();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const unblockUser = async (userId) => {
    try {
      await api(`/safety/block/${userId}`, { method: "DELETE" });
      flash(lang === "bn" ? "আনব্লক করা হয়েছে।" : "User unblocked.");
      await onUserRefresh();
      await loadData();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const decideVerification = async (userId, decision) => {
    await api(`/admin/verifications/${userId}`, {
      method: "PATCH",
      body: JSON.stringify({ decision }),
    });
    flash(`Verification ${decision}.`);
    await loadData();
  };

  const addCategory = async (e) => {
    e.preventDefault();
    try {
      await api("/admin/categories", {
        method: "POST",
        body: JSON.stringify(catForm),
      });
      setCatForm({ name: "", nameBn: "", type: "quick_job", minAge: 18 });
      flash("Category created.");
      await loadData();
    } catch (e) {
      flash(e.message, true);
    }
  };

  const toggleCategory = async (cat) => {
    await api(`/admin/categories/${cat._id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !cat.isActive }),
    });
    await loadData();
  };

  const deleteCategory = async (id) => {
    await api(`/admin/categories/${id}`, { method: "DELETE" });
    await loadData();
  };

  const updateReportStatus = async (id, status) => {
    await api(`/admin/reports/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    flash(`Report marked ${status}.`);
    await loadData();
  };

  const updateUserAccountStatus = async (userId, accountStatus) => {
    await api(`/admin/users/${userId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ accountStatus }),
    });
    flash(`User account ${accountStatus}.`);
    await loadData();
  };

  const moderateJob = async (jobId, moderationStatus) => {
    await api(`/admin/quick-jobs/${jobId}/moderation`, {
      method: "PATCH",
      body: JSON.stringify({ moderationStatus }),
    });
    flash(`Listing ${moderationStatus}.`);
    await loadData();
  };

  if (mode === "org") {
    const orgStatus =
      user?.organizationProfile?.verificationStatus || "unverified";
    const currentPlan = user?.organizationProfile?.subscriptionPlan || "free";
    const activeJobs = orgJobs.filter((j) =>
      ["published", "filled", "in_progress"].includes(j.status),
    );
    const completedJobs = orgJobs.filter((j) => j.status === "completed");

    return (
      <div className="page-wrap">
        <div className="page-head-clean">
          <div>
            <h1>{user?.organizationProfile?.orgName || tr(lang, "orgHub")}</h1>
            <p>
              {lang === "bn"
                ? "জব পোস্ট করুন, প্রস্তুত কর্মী খুঁজুন এবং আবেদনকারীদের পরিচালনা করুন।"
                : "Post quick jobs, find available people, and manage active work."}
            </p>
          </div>
          <div className="inline-actions">
            <button
              className="btn btn-primary"
              onClick={() => onNavigate?.("quickJobs", "post")}
            >
              <Plus size={16} /> {tr(lang, "postAQuickJob")}
            </button>
            <button
              className="btn btn-outline"
              onClick={() => onNavigate?.("quickJobs", "people")}
            >
              <Users size={16} /> {tr(lang, "availablePeople")}
            </button>
          </div>
        </div>

        <div className="summary-four-grid" style={{ marginBottom: 22 }}>
          <div className="clean-card">
            <small>{lang === "bn" ? "সক্রিয় জব" : "Active Jobs"}</small>
            <strong className="big-num">{activeJobs.length}</strong>
          </div>
          <div className="clean-card">
            <small>{lang === "bn" ? "সম্পন্ন জব" : "Completed Jobs"}</small>
            <strong className="big-num">{completedJobs.length}</strong>
          </div>
          <div className="clean-card">
            <small>{lang === "bn" ? "ভেরিফিকেশন" : "Verification"}</small>
            <strong className="big-num" style={{ fontSize: 18 }}>
              {orgStatus}
            </strong>
          </div>
          <div className="clean-card">
            <small>{lang === "bn" ? "প্ল্যান" : "Plan"}</small>
            <strong className="big-num" style={{ fontSize: 18 }}>
              {currentPlan.toUpperCase()}
            </strong>
          </div>
        </div>

        <div className="clean-card" style={{ marginBottom: 22 }}>
          <div className="row-between" style={{ marginBottom: 12 }}>
            <h3>{tr(lang, "myPostedJobs")}</h3>
            {orgStatus !== "verified" && orgStatus !== "pending" && (
              <button
                className="btn btn-soft btn-sm"
                onClick={requestVerification}
              >
                <ShieldCheck size={14} /> {tr(lang, "requestVerification")}
              </button>
            )}
          </div>
          <div className="stack-list">
            {orgJobs.length ? (
              orgJobs.map((j) => (
                <div className="item-row-card" key={j._id}>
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
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() =>
                      onNavigate?.("quickJobs", "browse", { jobId: j._id })
                    }
                  >
                    {lang === "bn" ? "আবেদন দেখুন" : "View Applicants"}{" "}
                    <ArrowRight size={14} />
                  </button>
                </div>
              ))
            ) : (
              <p className="muted">{tr(lang, "noData")}</p>
            )}
          </div>
        </div>

        <div className="two-col-grid">
          <form
            className="clean-card form-grid-clean"
            onSubmit={saveOrgProfile}
          >
            <h3 className="span-2">
              <Building2 size={16} /> Organization Details
            </h3>
            <label>
              <span>{tr(lang, "orgName")} *</span>
              <input
                required
                value={orgForm.orgName}
                onChange={(e) =>
                  setOrgForm({ ...orgForm, orgName: e.target.value })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "orgType")}</span>
              <input
                value={orgForm.orgType}
                onChange={(e) =>
                  setOrgForm({ ...orgForm, orgType: e.target.value })
                }
                placeholder="Event Agency, Retail..."
              />
            </label>
            <label>
              <span>Contact Email</span>
              <input
                type="email"
                value={orgForm.contactEmail}
                onChange={(e) =>
                  setOrgForm({ ...orgForm, contactEmail: e.target.value })
                }
              />
            </label>
            <label>
              <span>Contact Phone</span>
              <input
                value={orgForm.contactPhone}
                onChange={(e) =>
                  setOrgForm({ ...orgForm, contactPhone: e.target.value })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "location")}</span>
              <input
                value={orgForm.location}
                onChange={(e) =>
                  setOrgForm({ ...orgForm, location: e.target.value })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "website")}</span>
              <input
                value={orgForm.website}
                onChange={(e) =>
                  setOrgForm({ ...orgForm, website: e.target.value })
                }
                placeholder="https://..."
              />
            </label>
            <label>
              <span>{tr(lang, "repName")}</span>
              <input
                value={orgForm.representativeName}
                onChange={(e) =>
                  setOrgForm({ ...orgForm, representativeName: e.target.value })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "repRole")}</span>
              <input
                value={orgForm.representativeRole}
                onChange={(e) =>
                  setOrgForm({ ...orgForm, representativeRole: e.target.value })
                }
              />
            </label>
            <label className="span-2">
              <span>Description</span>
              <textarea
                rows="3"
                value={orgForm.description}
                onChange={(e) =>
                  setOrgForm({ ...orgForm, description: e.target.value })
                }
              />
            </label>
            <button className="btn btn-primary span-2">
              {tr(lang, "save")}
            </button>
          </form>

          <div className="clean-card">
            <h3>Organization Plans</h3>
            <div className="stack-list" style={{ marginTop: 14 }}>
              {[
                [
                  "free",
                  "Free Plan",
                  "৳0/mo — Post quick jobs & manage applicants",
                ],
                ["pro", "Pro Plan", "৳1,500/mo — Priority worker discovery"],
                [
                  "enterprise",
                  "Enterprise Plan",
                  "৳4,500/mo — Dedicated event hiring tools",
                ],
              ].map(([id, title, desc]) => (
                <div className="item-row-card" key={id}>
                  <div>
                    <strong>{title}</strong>
                    <small>{desc}</small>
                  </div>
                  <button
                    className={`btn btn-sm ${currentPlan === id ? "btn-soft" : "btn-primary"}`}
                    disabled={currentPlan === id}
                    onClick={() => chooseOrgPlan(id)}
                  >
                    {currentPlan === id ? "Active" : "Select"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "admin" && user?.role === "admin") {
    return (
      <div className="page-wrap">
        <div className="page-head-clean">
          <div>
            <h1>{tr(lang, "adminPanel")}</h1>
            <p>
              Manage verifications, categories, reports, disputes, moderation,
              and Time Credit monitoring.
            </p>
          </div>
        </div>

        <div className="summary-four-grid" style={{ marginBottom: 20 }}>
          <div className="clean-card">
            <small>Total Users</small>
            <strong className="big-num">{overview.users ?? 0}</strong>
          </div>
          <div className="clean-card">
            <small>Pending Verifications</small>
            <strong className="big-num">
              {overview.pendingVerifications ?? 0}
            </strong>
          </div>
          <div className="clean-card">
            <small>Open Reports</small>
            <strong className="big-num">{overview.openReports ?? 0}</strong>
          </div>
          <div className="clean-card">
            <small>Credit Transactions</small>
            <strong className="big-num">
              {overview.creditTransactions ?? 0}
            </strong>
          </div>
        </div>

        <div className="tabs-clean">
          <button
            className={`tab-pill ${adminTab === "verifications" ? "active" : ""}`}
            onClick={() => setAdminTab("verifications")}
          >
            Verifications ({verifications.length})
          </button>
          <button
            className={`tab-pill ${adminTab === "categories" ? "active" : ""}`}
            onClick={() => setAdminTab("categories")}
          >
            Categories ({categories.length})
          </button>
          <button
            className={`tab-pill ${adminTab === "reports" ? "active" : ""}`}
            onClick={() => setAdminTab("reports")}
          >
            Reports &amp; Disputes ({adminReports.length})
          </button>
          <button
            className={`tab-pill ${adminTab === "jobs" ? "active" : ""}`}
            onClick={() => setAdminTab("jobs")}
          >
            Listing Moderation ({adminJobs.length})
          </button>
          <button
            className={`tab-pill ${adminTab === "credits" ? "active" : ""}`}
            onClick={() => setAdminTab("credits")}
          >
            Credit Monitor ({creditLogs.length})
          </button>
        </div>

        {adminTab === "verifications" && (
          <div className="clean-card stack-list">
            {verifications.length ? (
              verifications.map((u) => (
                <div className="item-row-card" key={u._id}>
                  <div>
                    <strong>
                      {u.role === "organization"
                        ? `${u.organizationProfile?.orgName} (${u.name})`
                        : u.name}
                    </strong>
                    <small>
                      {u.email} · {u.role}
                    </small>
                  </div>
                  <div className="inline-actions">
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => decideVerification(u._id, "verified")}
                    >
                      Approve
                    </button>
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={() => decideVerification(u._id, "rejected")}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="muted">No pending verifications.</p>
            )}
          </div>
        )}

        {adminTab === "categories" && (
          <div className="two-col-grid">
            <form className="clean-card form-grid-clean" onSubmit={addCategory}>
              <h3 className="span-2">Add Category</h3>
              <label>
                <span>English Name *</span>
                <input
                  required
                  value={catForm.name}
                  onChange={(e) =>
                    setCatForm({ ...catForm, name: e.target.value })
                  }
                />
              </label>
              <label>
                <span>Bangla Name *</span>
                <input
                  required
                  value={catForm.nameBn}
                  onChange={(e) =>
                    setCatForm({ ...catForm, nameBn: e.target.value })
                  }
                />
              </label>
              <label>
                <span>Type</span>
                <select
                  value={catForm.type}
                  onChange={(e) =>
                    setCatForm({ ...catForm, type: e.target.value })
                  }
                >
                  <option value="quick_job">Quick Job</option>
                  <option value="skill_exchange">Skill Exchange</option>
                  <option value="service">Legacy Service</option>
                </select>
              </label>
              <label>
                <span>Minimum Age</span>
                <input
                  type="number"
                  min="13"
                  max="25"
                  value={catForm.minAge}
                  onChange={(e) =>
                    setCatForm({ ...catForm, minAge: Number(e.target.value) })
                  }
                />
              </label>
              <button className="btn btn-primary span-2">
                <Plus size={15} /> Add Category
              </button>
            </form>
            <div className="clean-card stack-list">
              {categories.map((c) => (
                <div className="item-row-card" key={c._id}>
                  <div>
                    <strong>
                      {c.name} / {c.nameBn}
                    </strong>
                    <small>
                      {c.type} · Min age: {c.minAge}
                    </small>
                  </div>
                  <div className="inline-actions">
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={() => toggleCategory(c)}
                    >
                      {c.isActive ? "Disable" : "Enable"}
                    </button>
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={() => deleteCategory(c._id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {adminTab === "reports" && (
          <div className="clean-card stack-list">
            {adminReports.length ? (
              adminReports.map((rep) => (
                <div
                  className="item-row-card"
                  key={rep._id}
                  style={{ alignItems: "flex-start" }}
                >
                  <div>
                    <strong>
                      {rep.reason} {rep.isDispute ? "(Dispute)" : ""}
                    </strong>
                    <small>
                      {rep.targetType} · By: {rep.reporter?.name}{" "}
                      {rep.reportedUser
                        ? `· Against: ${rep.reportedUser.name}`
                        : ""}
                    </small>
                    {rep.details && <small>{rep.details}</small>}
                  </div>
                  <div className="inline-actions">
                    <span className={`status status-${rep.status}`}>
                      {stLabel(lang, rep.status)}
                    </span>
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={() =>
                        updateReportStatus(rep._id, "under_review")
                      }
                    >
                      Review
                    </button>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => updateReportStatus(rep._id, "resolved")}
                    >
                      Resolve
                    </button>
                    {rep.reportedUser && (
                      <button
                        className="btn btn-soft btn-sm"
                        onClick={() =>
                          updateUserAccountStatus(
                            rep.reportedUser._id,
                            "suspended",
                          )
                        }
                      >
                        Suspend
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="muted">{tr(lang, "noData")}</p>
            )}
          </div>
        )}

        {adminTab === "jobs" && (
          <div className="clean-card stack-list">
            {adminJobs.map((j) => (
              <div className="item-row-card" key={j._id}>
                <div>
                  <strong>{j.title}</strong>
                  <small>
                    {j.poster?.name} · {j.moderationStatus}
                  </small>
                </div>
                <div className="inline-actions">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => moderateJob(j._id, "approved")}
                  >
                    Approve
                  </button>
                  <button
                    className="btn btn-soft btn-sm"
                    onClick={() => moderateJob(j._id, "flagged")}
                  >
                    Flag
                  </button>
                  <button
                    className="btn btn-soft btn-sm"
                    onClick={() => moderateJob(j._id, "removed")}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {adminTab === "credits" && (
          <div className="clean-card stack-list">
            {creditLogs.length ? (
              creditLogs.map((tx) => (
                <div className="item-row-card" key={tx._id}>
                  <div>
                    <strong>
                      {tx.user?.name}: {tx.description}
                    </strong>
                    <small>
                      {tx.type} · Balance after: {tx.balanceAfter}
                    </small>
                  </div>
                  <span className="pill-soft">
                    <Wallet size={13} /> {tx.amount}
                  </span>
                </div>
              ))
            ) : (
              <p className="muted">{tr(lang, "noData")}</p>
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
          <h1>{tr(lang, "safetyCenter")}</h1>
          <p>
            {lang === "bn"
              ? "ভেরিফিকেশন, রিপোর্ট ও ব্লক করা অ্যাকাউন্ট পরিচালনা করুন।"
              : "Verification, safety tips, reporting, and blocked users."}
          </p>
        </div>
        {user &&
          user.verificationStatus !== "verified" &&
          user.verificationStatus !== "pending" && (
            <button className="btn btn-primary" onClick={requestVerification}>
              <CheckCircle2 size={15} /> {tr(lang, "requestVerification")}
            </button>
          )}
      </div>

      <div className="info-banner-clean" style={{ marginBottom: 20 }}>
        <ShieldCheck size={20} />
        <div>
          <strong>
            {lang === "bn" ? "নিরাপত্তা নির্দেশনা" : "Safety Reminder"}
          </strong>
          <p>
            {lang === "bn"
              ? "অফলাইন শেখানো বা কাজের ক্ষেত্রে সর্বদা নিরাপদ জনসমাগমপূর্ণ স্থানে দেখা করুন।"
              : "Always choose safe, public places for offline learning sessions and work. Under-18 users require guardian details and consent."}
          </p>
        </div>
      </div>

      <div className="two-col-grid">
        <form
          className="clean-card form-grid-clean"
          onSubmit={submitSafetyReport}
        >
          <h3 className="span-2">
            <ShieldAlert size={16} /> {tr(lang, "reportBtn")}
          </h3>
          <label>
            <span>Type</span>
            <select
              value={reportForm.targetType}
              onChange={(e) =>
                setReportForm({ ...reportForm, targetType: e.target.value })
              }
            >
              <option value="user">User / Behavior</option>
              <option value="quick_job">Quick Job Listing</option>
              <option value="session">Learning Session / Credit Dispute</option>
            </select>
          </label>
          <label>
            <span>Reference ID (optional)</span>
            <input
              value={reportForm.targetId}
              onChange={(e) =>
                setReportForm({ ...reportForm, targetId: e.target.value })
              }
              placeholder="Listing or session ID"
            />
          </label>
          <label className="span-2">
            <span>Reason *</span>
            <input
              required
              value={reportForm.reason}
              onChange={(e) =>
                setReportForm({ ...reportForm, reason: e.target.value })
              }
              placeholder="Describe what happened..."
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
            <span>Open as formal dispute</span>
          </label>
          <button className="btn btn-primary span-2">
            {tr(lang, "reportBtn")}
          </button>
        </form>

        <div className="stack-list">
          <div className="clean-card">
            <h3>My Reports &amp; Disputes</h3>
            <div className="stack-list" style={{ marginTop: 10 }}>
              {reports.length ? (
                reports.map((rep) => (
                  <div className="item-row-card" key={rep._id}>
                    <div>
                      <strong>{rep.reason}</strong>
                      <small>
                        {rep.targetType} ·{" "}
                        {new Date(rep.createdAt).toLocaleDateString()}
                      </small>
                    </div>
                    <span className={`status status-${rep.status}`}>
                      {stLabel(lang, rep.status)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="muted">{tr(lang, "noData")}</p>
              )}
            </div>
          </div>

          <div className="clean-card">
            <h3>Blocked Users</h3>
            <div className="stack-list" style={{ marginTop: 10 }}>
              {blocked.length ? (
                blocked.map((b) => (
                  <div className="item-row-card" key={b._id}>
                    <div>
                      <strong>{b.name}</strong>
                      <small>{b.role}</small>
                    </div>
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={() => unblockUser(b._id)}
                    >
                      <Ban size={13} /> {tr(lang, "unblockBtn")}
                    </button>
                  </div>
                ))
              ) : (
                <p className="muted">{tr(lang, "noData")}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
