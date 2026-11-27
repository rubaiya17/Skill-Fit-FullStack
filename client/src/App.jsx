import React, { useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import { api, getToken, BASE } from "./api";
import { tr, stLabel } from "./i18n";
import HomePage from "./components/HomePage";
import InfoPages from "./components/InfoPages";
import SkillExchangeView from "./components/SkillExchangeView";
import QuickJobsView from "./components/QuickJobsView";
import AdminSafetyView from "./components/AdminSafetyView";
import {
  Bell,
  Menu,
  X,
  Sun,
  Moon,
  Globe,
  ArrowRight,
  Sparkles,
  BriefcaseBusiness,
  GraduationCap,
  Clock,
  Wallet,
  Plus,
  Users,
  Building2,
  ShieldCheck,
  ShieldAlert,
  UserRound,
  LogOut,
  ClipboardList,
} from "lucide-react";

export default function App() {
  const [user, setUser] = useState(null);
  const [lang, setLang] = useState(
    localStorage.getItem("skillfit_lang") || "en",
  );
  const [page, setPage] = useState("home");
  const [skillTab, setSkillTab] = useState("teachers");
  const [quickTab, setQuickTab] = useState("browse");
  const [navParams, setNavParams] = useState({});

  const [skillCats, setSkillCats] = useState([]);
  const [homeTeachers, setHomeTeachers] = useState([]);
  const [homeQuickJobs, setHomeQuickJobs] = useState([]);
  const [homePeople, setHomePeople] = useState([]);

  // Dashboard summaries from real APIs
  const [mySessions, setMySessions] = useState([]);
  const [myApps, setMyApps] = useState([]);
  const [myPostedJobs, setMyPostedJobs] = useState([]);
  const [myAvails, setMyAvails] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "individual",
    phone: "",
    address: "",
    dateOfBirth: "",
    guardianName: "",
    guardianPhone: "",
    guardianConsent: false,
    orgName: "",
    orgType: "",
    representativeRole: "",
  });

  const [dark, setDark] = useState(
    localStorage.getItem("skillfit_dark") === "1",
  );
  const [mobileMenu, setMobileMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const flash = (s, bad = false) => {
    setMessage(bad ? "" : s);
    setError(bad ? s : "");
    setTimeout(() => {
      setMessage("");
      setError("");
    }, 4500);
  };

  const toggleLang = () => {
    const next = lang === "en" ? "bn" : "en";
    setLang(next);
    localStorage.setItem("skillfit_lang", next);
  };

  const loadHomeData = async () => {
    try {
      const [cRes, tRes, qRes, pRes] = await Promise.all([
        api("/skill-exchange/categories?type=skill_exchange"),
        api("/skill-exchange/teachers"),
        api("/quick-jobs"),
        api("/quick-jobs/availability/search"),
      ]);
      setSkillCats(cRes.categories || []);
      setHomeTeachers((tRes.teachers || []).slice(0, 3));
      setHomeQuickJobs((qRes.jobs || []).slice(0, 3));
      setHomePeople((pRes.availabilities || []).slice(0, 3));
    } catch {
      // Degrades cleanly if server is starting
    }
  };

  const loadUser = async () => {
    if (!getToken()) return;
    try {
      const d = await api("/auth/me");
      setUser(d.user);
    } catch {
      localStorage.removeItem("skillfit_token");
      setUser(null);
    }
  };

  const loadUserSummaries = async () => {
    if (!user) return;
    try {
      const isOrg = user.role === "organization";
      const [notifRes, postedRes, sessRes, appRes, availRes] =
        await Promise.all([
          api("/notifications").catch(() => ({ notifications: [] })),
          api("/quick-jobs?mine=true").catch(() => ({ jobs: [] })),
          !isOrg && user.role !== "admin"
            ? api("/skill-exchange/sessions").catch(() => ({ sessions: [] }))
            : Promise.resolve({ sessions: [] }),
          !isOrg && user.role !== "admin"
            ? api("/quick-jobs/applications/mine").catch(() => ({
                applications: [],
              }))
            : Promise.resolve({ applications: [] }),
          !isOrg && user.role !== "admin"
            ? api("/quick-jobs/availability/mine").catch(() => ({
                availabilities: [],
              }))
            : Promise.resolve({ availabilities: [] }),
        ]);
      setNotifications(notifRes.notifications || []);
      setMyPostedJobs(postedRes.jobs || []);
      setMySessions(sessRes.sessions || []);
      setMyApps(appRes.applications || []);
      setMyAvails(availRes.availabilities || []);
    } catch {
      // Handled per endpoint
    }
  };

  useEffect(() => {
    loadUser();
    loadHomeData();
  }, []);

  useEffect(() => {
    if (user) {
      loadUserSummaries();
      const socket = io(BASE.replace(/\/api$/, ""));
      socket.on("connect", () => socket.emit("join", user.id));
      socket.on("notification", (n) => setNotifications((p) => [n, ...p]));
      return () => socket.disconnect();
    }
  }, [user?.id]);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.dataset.lang = lang;
    localStorage.setItem("skillfit_dark", dark ? "1" : "0");
  }, [dark, lang]);

  const openPage = (targetPage, subTab = null, params = {}) => {
    if (
      targetPage === "auth" &&
      (subTab === "login" || subTab === "register")
    ) {
      setAuthMode(subTab);
    }
    if (targetPage === "skillExchange") {
      setSkillTab(subTab || (user ? "matches" : "teachers"));
    }
    if (targetPage === "quickJobs") {
      setQuickTab(subTab || "browse");
    }
    setNavParams(params || {});
    setPage(targetPage);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const logout = () => {
    localStorage.removeItem("skillfit_token");
    setUser(null);
    setNotifications([]);
    openPage("home");
    flash(lang === "bn" ? "সফলভাবে লগ আউট হয়েছে।" : "Logged out.");
  };

  const isAuthDobMinor = useMemo(() => {
    if (!authForm.dateOfBirth) return false;
    const b = new Date(authForm.dateOfBirth);
    if (Number.isNaN(b.getTime())) return false;
    const t = new Date();
    let age = t.getFullYear() - b.getFullYear();
    const m = t.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && t.getDate() < b.getDate())) age--;
    return age < 18;
  }, [authForm.dateOfBirth]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { ...authForm };
      if (payload.role === "organization") {
        payload.organizationProfile = {
          orgName: authForm.orgName,
          orgType: authForm.orgType,
          representativeRole: authForm.representativeRole,
          location: authForm.address,
        };
      }
      const d = await api(`/auth/${authMode}`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      localStorage.setItem("skillfit_token", d.token);
      setUser(d.user);
      openPage(
        d.user.role === "admin"
          ? "admin"
          : d.user.role === "organization"
            ? "orgHub"
            : "dashboard",
      );
      flash(
        authMode === "login"
          ? lang === "bn"
            ? "স্বাগতম!"
            : "Welcome back!"
          : lang === "bn"
            ? "অ্যাকাউন্ট তৈরি সম্পন্ন হয়েছে!"
            : "Account created!",
      );
    } catch (e) {
      flash(e.message, true);
    } finally {
      setBusy(false);
    }
  };

  const isOrg = user?.role === "organization";
  const isAdmin = user?.role === "admin";
  const isIndividual = user && !isOrg && !isAdmin;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const learningRequests = mySessions.filter(
    (s) => String(s.learner?._id) === String(user?.id),
  );
  const teachingSessions = mySessions.filter(
    (s) => String(s.teacher?._id) === String(user?.id),
  );
  const activeAvailCount = myAvails.filter((a) => a.status === "active").length;

  const renderDashboard = () => (
    <div className="page-wrap">
      <div className="page-head-clean">
        <div>
          <h1>{tr(lang, "dashHello")}</h1>
          <p>
            {user?.name} · {tr(lang, "creditRuleTitle")}
          </p>
        </div>
        <div className="inline-actions">
          <button
            className="btn btn-outline"
            onClick={() => openPage("skillExchange", "teachers")}
          >
            <Sparkles size={16} /> {tr(lang, "exploreSkills")}
          </button>
          <button
            className="btn btn-outline"
            onClick={() => openPage("skillExchange", "skills")}
          >
            <GraduationCap size={16} /> {tr(lang, "iCanTeach")}
          </button>
          <button
            className="btn btn-outline"
            onClick={() => openPage("quickJobs", "browse")}
          >
            <BriefcaseBusiness size={16} /> {tr(lang, "findAJob")}
          </button>
          <button
            className="btn btn-soft"
            onClick={() => openPage("quickJobs", "availability")}
          >
            <Clock size={16} /> {tr(lang, "iAmAvailable")}
          </button>
          <button
            className="btn btn-primary"
            onClick={() => openPage("quickJobs", "post")}
          >
            <Plus size={16} /> {tr(lang, "postAQuickJob")}
          </button>
        </div>
      </div>

      <div className="summary-four-grid">
        <button
          className="clean-card"
          style={{ textAlign: "left" }}
          onClick={() => openPage("skillExchange", "skills")}
        >
          <small>{tr(lang, "mySkills")}</small>
          <strong className="big-num">
            {(user?.teachSkills?.length || 0) +
              (user?.learnSkills?.length || 0)}
          </strong>
          <small className="muted">
            {user?.teachSkills?.length || 0} teach ·{" "}
            {user?.learnSkills?.length || 0} learn
          </small>
        </button>
        <button
          className="clean-card"
          style={{ textAlign: "left" }}
          onClick={() => openPage("skillExchange", "credits")}
        >
          <small>{tr(lang, "creditBalance")}</small>
          <strong className="big-num">{user?.creditBalance || 0}</strong>
          <small className="muted">{user?.pendingCredits || 0} pending</small>
        </button>
        <button
          className="clean-card"
          style={{ textAlign: "left" }}
          onClick={() => openPage("skillExchange", "sessions")}
        >
          <small>
            {tr(lang, "myLearningRequests")} / {tr(lang, "myTeachingSessions")}
          </small>
          <strong className="big-num">
            {learningRequests.length} / {teachingSessions.length}
          </strong>
          <small className="muted">
            {mySessions.filter((s) => s.status === "requested").length} pending
          </small>
        </button>
        <button
          className="clean-card"
          style={{ textAlign: "left" }}
          onClick={() => openPage("quickJobs", "applications")}
        >
          <small>
            {tr(lang, "myJobApplications")} / {tr(lang, "myPostedJobs")}
          </small>
          <strong className="big-num">
            {myApps.length} / {myPostedJobs.length}
          </strong>
          <small className="muted">
            {activeAvailCount} active availability
          </small>
        </button>
      </div>

      <div className="two-col-grid">
        <div className="clean-card">
          <div className="row-between" style={{ marginBottom: 12 }}>
            <h3>{tr(lang, "mySessions")}</h3>
            <button
              className="btn btn-soft btn-sm"
              onClick={() => openPage("skillExchange", "sessions")}
            >
              {lang === "bn" ? "সব দেখুন" : "View all"}
            </button>
          </div>
          {mySessions.length ? (
            mySessions.slice(0, 4).map((s) => (
              <div
                className="item-row-card"
                key={s._id}
                style={{ marginTop: 8 }}
              >
                <div>
                  <strong>{s.skillName}</strong>
                  <small>
                    {new Date(s.scheduledDate).toLocaleDateString()} ·{" "}
                    {s.startTime}
                  </small>
                </div>
                <span className={`status status-${s.status}`}>
                  {stLabel(lang, s.status)}
                </span>
              </div>
            ))
          ) : (
            <p className="muted">{tr(lang, "noData")}</p>
          )}
        </div>

        <div className="clean-card">
          <div className="row-between" style={{ marginBottom: 12 }}>
            <h3>{tr(lang, "myJobApplications")}</h3>
            <button
              className="btn btn-soft btn-sm"
              onClick={() => openPage("quickJobs", "applications")}
            >
              {lang === "bn" ? "সব দেখুন" : "View all"}
            </button>
          </div>
          {myApps.length ? (
            myApps.slice(0, 4).map((a) => (
              <div
                className="item-row-card"
                key={a._id}
                style={{ marginTop: 8 }}
              >
                <div>
                  <strong>{a.job?.title || "Quick Job"}</strong>
                  <small>{a.job?.location || ""}</small>
                </div>
                <span className={`status status-${a.status}`}>
                  {stLabel(lang, a.status)}
                </span>
              </div>
            ))
          ) : (
            <p className="muted">{tr(lang, "noData")}</p>
          )}
        </div>
      </div>
    </div>
  );

  const renderAuth = () => (
    <div className="auth-box">
      <form className="clean-card form-grid-clean" onSubmit={handleAuth}>
        <div className="span-2">
          <h2>
            {authMode === "login" ? tr(lang, "login") : tr(lang, "signup")}
          </h2>
          <p className="muted">{tr(lang, "heroDesc")}</p>
        </div>

        {authMode === "register" && (
          <>
            <label className="span-2">
              <span>{tr(lang, "fullName")} *</span>
              <input
                required
                value={authForm.name}
                onChange={(e) =>
                  setAuthForm({ ...authForm, name: e.target.value })
                }
                placeholder="e.g. Rahim Uddin"
              />
            </label>
            <label className="span-2">
              <span>Account Type *</span>
              <select
                value={authForm.role}
                onChange={(e) =>
                  setAuthForm({ ...authForm, role: e.target.value })
                }
              >
                <option value="individual">{tr(lang, "individualAcc")}</option>
                <option value="organization">
                  {tr(lang, "organizationAcc")}
                </option>
              </select>
            </label>
            <label>
              <span>{tr(lang, "phone")}</span>
              <input
                value={authForm.phone}
                onChange={(e) =>
                  setAuthForm({ ...authForm, phone: e.target.value })
                }
                placeholder="01XXXXXXXXX"
              />
            </label>
            <label>
              <span>{tr(lang, "location")}</span>
              <input
                value={authForm.address}
                onChange={(e) =>
                  setAuthForm({ ...authForm, address: e.target.value })
                }
                placeholder="Dhaka / Chattogram"
              />
            </label>

            {authForm.role === "organization" ? (
              <>
                <label>
                  <span>{tr(lang, "orgName")} *</span>
                  <input
                    required
                    value={authForm.orgName}
                    onChange={(e) =>
                      setAuthForm({ ...authForm, orgName: e.target.value })
                    }
                    placeholder="Organization or company name"
                  />
                </label>
                <label>
                  <span>{tr(lang, "orgType")}</span>
                  <input
                    value={authForm.orgType}
                    onChange={(e) =>
                      setAuthForm({ ...authForm, orgType: e.target.value })
                    }
                    placeholder="Event Agency, Shop, NGO..."
                  />
                </label>
                <label className="span-2">
                  <span>{tr(lang, "repRole")}</span>
                  <input
                    value={authForm.representativeRole}
                    onChange={(e) =>
                      setAuthForm({
                        ...authForm,
                        representativeRole: e.target.value,
                      })
                    }
                    placeholder="Coordinator / Manager"
                  />
                </label>
              </>
            ) : (
              <>
                <label className="span-2">
                  <span>{tr(lang, "dob")}</span>
                  <input
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    value={authForm.dateOfBirth}
                    onChange={(e) =>
                      setAuthForm({ ...authForm, dateOfBirth: e.target.value })
                    }
                  />
                </label>
                {isAuthDobMinor && (
                  <>
                    <label>
                      <span>{tr(lang, "guardianName")} *</span>
                      <input
                        required
                        value={authForm.guardianName}
                        onChange={(e) =>
                          setAuthForm({
                            ...authForm,
                            guardianName: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label>
                      <span>{tr(lang, "guardianPhone")} *</span>
                      <input
                        required
                        value={authForm.guardianPhone}
                        onChange={(e) =>
                          setAuthForm({
                            ...authForm,
                            guardianPhone: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="span-2 check-clean">
                      <input
                        type="checkbox"
                        required
                        checked={authForm.guardianConsent}
                        onChange={(e) =>
                          setAuthForm({
                            ...authForm,
                            guardianConsent: e.target.checked,
                          })
                        }
                      />{" "}
                      <span>{tr(lang, "guardianConsent")}</span>
                    </label>
                  </>
                )}
              </>
            )}
          </>
        )}

        <label className="span-2">
          <span>{tr(lang, "email")} *</span>
          <input
            required
            type="email"
            value={authForm.email}
            onChange={(e) =>
              setAuthForm({ ...authForm, email: e.target.value })
            }
            placeholder="you@example.com"
          />
        </label>
        <label className="span-2">
          <span>{tr(lang, "password")} *</span>
          <input
            required
            minLength="8"
            type="password"
            value={authForm.password}
            onChange={(e) =>
              setAuthForm({ ...authForm, password: e.target.value })
            }
            placeholder="At least 8 characters"
          />
        </label>

        <button className="btn btn-primary btn-lg span-2" disabled={busy}>
          {busy
            ? "..."
            : authMode === "login"
              ? tr(lang, "login")
              : tr(lang, "signup")}{" "}
          <ArrowRight size={16} />
        </button>

        <div className="auth-switch-row span-2">
          {authMode === "login"
            ? lang === "bn"
              ? "অ্যাকাউন্ট নেই?"
              : "Don't have an account?"
            : lang === "bn"
              ? "আগে থেকেই অ্যাকাউন্ট আছে?"
              : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() =>
              setAuthMode(authMode === "login" ? "register" : "login")
            }
          >
            {authMode === "login" ? tr(lang, "signup") : tr(lang, "login")}
          </button>
        </div>
      </form>
    </div>
  );

  const renderNotifications = () => (
    <div className="narrow-page">
      <div className="page-head-clean">
        <h1>
          <Bell size={24} /> {tr(lang, "notifications")}
        </h1>
      </div>
      {notifications.length ? (
        <div className="stack-list">
          {notifications.map((n) => (
            <div
              className="clean-card row-between"
              key={n._id}
              style={{ opacity: n.read ? 0.65 : 1 }}
            >
              <div>
                <strong>{n.title}</strong>
                <p className="card-summary">{n.message}</p>
                <small className="muted">
                  {new Date(n.createdAt).toLocaleString()}
                </small>
              </div>
              {!n.read && (
                <button
                  className="btn btn-soft btn-sm"
                  onClick={async () => {
                    await api(`/notifications/${n._id}/read`, {
                      method: "PATCH",
                    });
                    setNotifications((p) =>
                      p.map((x) =>
                        x._id === n._id ? { ...x, read: true } : x,
                      ),
                    );
                  }}
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-box">
          <Bell size={28} />
          <p>{tr(lang, "noData")}</p>
        </div>
      )}
    </div>
  );

  let content = null;
  if (page === "home") {
    content = (
      <HomePage
        user={user}
        lang={lang}
        categories={skillCats}
        teachers={homeTeachers}
        quickJobs={homeQuickJobs}
        availablePeople={homePeople}
        onNavigate={openPage}
      />
    );
  } else if (["about", "help", "contact", "terms"].includes(page)) {
    content = <InfoPages page={page} lang={lang} onNavigate={openPage} />;
  } else if (page === "skillExchange") {
    content = (
      <SkillExchangeView
        user={user}
        lang={lang}
        initialTab={skillTab}
        navParams={navParams}
        onUserRefresh={loadUser}
        flash={flash}
        onRequireAuth={() => openPage("auth", "login")}
      />
    );
  } else if (page === "quickJobs") {
    content = (
      <QuickJobsView
        user={user}
        lang={lang}
        initialTab={quickTab}
        navParams={navParams}
        flash={flash}
        onRequireAuth={() => openPage("auth", "login")}
      />
    );
  } else if (!user) {
    content =
      page === "auth" ? (
        renderAuth()
      ) : (
        <HomePage
          user={user}
          lang={lang}
          categories={skillCats}
          teachers={homeTeachers}
          quickJobs={homeQuickJobs}
          availablePeople={homePeople}
          onNavigate={openPage}
        />
      );
  } else if (page === "dashboard") {
    content = isOrg ? (
      <AdminSafetyView
        user={user}
        lang={lang}
        mode="org"
        onUserRefresh={loadUser}
        flash={flash}
        onNavigate={openPage}
      />
    ) : isAdmin ? (
      <AdminSafetyView
        user={user}
        lang={lang}
        mode="admin"
        onUserRefresh={loadUser}
        flash={flash}
        onNavigate={openPage}
      />
    ) : (
      renderDashboard()
    );
  } else if (page === "orgHub") {
    content = (
      <AdminSafetyView
        user={user}
        lang={lang}
        mode="org"
        onUserRefresh={loadUser}
        flash={flash}
        onNavigate={openPage}
      />
    );
  } else if (page === "safety") {
    content = (
      <AdminSafetyView
        user={user}
        lang={lang}
        mode="safety"
        onUserRefresh={loadUser}
        flash={flash}
        onNavigate={openPage}
      />
    );
  } else if (page === "admin") {
    content = (
      <AdminSafetyView
        user={user}
        lang={lang}
        mode="admin"
        onUserRefresh={loadUser}
        flash={flash}
        onNavigate={openPage}
      />
    );
  } else if (page === "notifications") {
    content = renderNotifications();
  } else if (page === "profile") {
    content = (
      <ProfilePage
        user={user}
        lang={lang}
        onSave={async (data) => {
          const d = await api("/auth/me", {
            method: "PATCH",
            body: JSON.stringify(data),
          });
          setUser(d.user);
          flash(lang === "bn" ? "প্রোফাইল সেভ হয়েছে।" : "Profile updated.");
        }}
        onLogout={logout}
      />
    );
  } else {
    content = renderDashboard();
  }

  return (
    <div className="app-layout">
      <header className="site-header">
        <div className="container header-inner">
          <button className="brand-btn" onClick={() => openPage("home")}>
            <span className="brand-mark">SF</span>
            <span>
              <span className="brand-name">Skill Fit</span>
              <span className="brand-sub">{tr(lang, "brandSub")}</span>
            </span>
          </button>

          <nav className="main-nav">
            <button
              className={`nav-link ${page === "home" ? "active" : ""}`}
              onClick={() => openPage("home")}
            >
              {tr(lang, "home")}
            </button>
            <button
              className={`nav-link ${page === "skillExchange" ? "active" : ""}`}
              onClick={() =>
                openPage("skillExchange", user ? "matches" : "teachers")
              }
            >
              {tr(lang, "skillExchange")}
            </button>
            <button
              className={`nav-link ${page === "quickJobs" ? "active" : ""}`}
              onClick={() => openPage("quickJobs", "browse")}
            >
              {tr(lang, "quickJobs")}
            </button>
            <button
              className={`nav-link ${page === "about" ? "active" : ""}`}
              onClick={() => openPage("about")}
            >
              {tr(lang, "about")}
            </button>
          </nav>

          <div className="header-actions">
            <button className="lang-btn" onClick={toggleLang}>
              <Globe size={16} /> {lang === "en" ? "বাংলা" : "English"}
            </button>
            <button
              className="icon-btn desktop-only"
              onClick={() => setDark(!dark)}
              title="Theme"
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {user ? (
              <>
                <button
                  className="icon-btn"
                  onClick={() => openPage("notifications")}
                  title={tr(lang, "notifications")}
                >
                  <Bell size={18} />
                  {unreadCount > 0 && <span className="dot-badge" />}
                </button>
                <button
                  className="user-pill desktop-only"
                  onClick={() => openPage("dashboard")}
                >
                  <span className="avatar small">
                    {user.name?.[0]?.toUpperCase()}
                  </span>
                  <span>{user.name.split(" ")[0]}</span>
                </button>
              </>
            ) : (
              <div className="inline-actions desktop-only">
                <button
                  className="btn btn-soft btn-sm"
                  onClick={() => openPage("auth", "login")}
                >
                  {tr(lang, "login")}
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => openPage("auth", "register")}
                >
                  {tr(lang, "signup")}
                </button>
              </div>
            )}
            <button
              className="icon-btn mobile-toggle"
              onClick={() => setMobileMenu(!mobileMenu)}
              aria-label="Menu"
            >
              {mobileMenu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileMenu && (
          <div className="mobile-drawer">
            <button className="nav-link" onClick={() => openPage("home")}>
              {tr(lang, "home")}
            </button>
            <button
              className="nav-link"
              onClick={() =>
                openPage("skillExchange", user ? "matches" : "teachers")
              }
            >
              {tr(lang, "skillExchange")}
            </button>
            <button
              className="nav-link"
              onClick={() => openPage("quickJobs", "browse")}
            >
              {tr(lang, "quickJobs")}
            </button>
            <button className="nav-link" onClick={() => openPage("about")}>
              {tr(lang, "about")}
            </button>
            {user ? (
              <>
                <button
                  className="nav-link"
                  onClick={() => openPage("dashboard")}
                >
                  {tr(lang, "dashboard")}
                </button>
                <button
                  className="nav-link"
                  onClick={() => openPage("profile")}
                >
                  {tr(lang, "profile")}
                </button>
                <button className="nav-link" onClick={() => setDark(!dark)}>
                  {dark ? tr(lang, "lightMode") : tr(lang, "darkMode")}
                </button>
                <button className="nav-link" onClick={logout}>
                  {tr(lang, "signOut")}
                </button>
              </>
            ) : (
              <div className="inline-actions" style={{ marginTop: 8 }}>
                <button
                  className="btn btn-soft"
                  onClick={() => openPage("auth", "login")}
                >
                  {tr(lang, "login")}
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => openPage("auth", "register")}
                >
                  {tr(lang, "signup")}
                </button>
              </div>
            )}
          </div>
        )}

        {user && (
          <div className="workspace-strip">
            <div className="container workspace-strip-inner">
              <button
                className={`tab-pill ${page === "dashboard" ? "active" : ""}`}
                onClick={() => openPage("dashboard")}
              >
                {tr(lang, "dashboard")}
              </button>
              {isAdmin && (
                <button
                  className={`tab-pill ${page === "admin" ? "active" : ""}`}
                  onClick={() => openPage("admin")}
                >
                  <ShieldCheck size={14} /> {tr(lang, "adminPanel")}
                </button>
              )}
              {isOrg && (
                <button
                  className={`tab-pill ${page === "orgHub" ? "active" : ""}`}
                  onClick={() => openPage("orgHub")}
                >
                  <Building2 size={14} /> {tr(lang, "orgHub")}
                </button>
              )}
              {isIndividual && (
                <>
                  <button
                    className={`tab-pill ${page === "skillExchange" && skillTab !== "credits" ? "active" : ""}`}
                    onClick={() => openPage("skillExchange", "matches")}
                  >
                    <Sparkles size={14} /> {tr(lang, "skillExchange")}
                  </button>
                  <button
                    className={`tab-pill ${page === "skillExchange" && skillTab === "credits" ? "active" : ""}`}
                    onClick={() => openPage("skillExchange", "credits")}
                  >
                    <Wallet size={14} /> {tr(lang, "creditsWallet")} (
                    {user.creditBalance || 0})
                  </button>
                  <button
                    className={`tab-pill ${page === "quickJobs" && quickTab === "availability" ? "active" : ""}`}
                    onClick={() => openPage("quickJobs", "availability")}
                  >
                    <Clock size={14} /> {tr(lang, "iAmAvailable")}
                  </button>
                </>
              )}
              <button
                className={`tab-pill ${page === "quickJobs" && quickTab !== "availability" ? "active" : ""}`}
                onClick={() => openPage("quickJobs", isOrg ? "post" : "browse")}
              >
                <BriefcaseBusiness size={14} /> {tr(lang, "quickJobs")}
              </button>
              <button
                className={`tab-pill ${page === "safety" ? "active" : ""}`}
                onClick={() => openPage("safety")}
              >
                <ShieldAlert size={14} /> {tr(lang, "safetyCenter")}
              </button>
              <button
                className={`tab-pill ${page === "profile" ? "active" : ""}`}
                onClick={() => openPage("profile")}
              >
                <UserRound size={14} /> {tr(lang, "profile")}
              </button>
              <button className="tab-pill" onClick={logout}>
                <LogOut size={14} /> {tr(lang, "signOut")}
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="main-content">
        <div className="container">
          {(message || error) && (
            <div className={`toast-clean ${error ? "is-error" : ""}`}>
              <span>{error || message}</span>
              <button
                onClick={() => {
                  setError("");
                  setMessage("");
                }}
              >
                <X size={16} />
              </button>
            </div>
          )}
          {content}
        </div>
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <div className="brand-btn" style={{ marginBottom: 10 }}>
              <span className="brand-mark">SF</span>
              <span>
                <span className="brand-name">Skill Fit</span>
                <span className="brand-sub">{tr(lang, "brandSub")}</span>
              </span>
            </div>
            <p className="muted">{tr(lang, "heroDesc")}</p>
          </div>
          <div className="footer-links">
            <h4>{lang === "bn" ? "সেবাসমূহ" : "Platform"}</h4>
            <button onClick={() => openPage("skillExchange", "teachers")}>
              {tr(lang, "skillExchange")}
            </button>
            <button onClick={() => openPage("quickJobs", "browse")}>
              {tr(lang, "quickJobs")}
            </button>
            <button onClick={() => openPage("quickJobs", "people")}>
              {tr(lang, "availablePeople")}
            </button>
          </div>
          <div className="footer-links">
            <h4>{lang === "bn" ? "তথ্য ও সহায়তা" : "Support"}</h4>
            <button onClick={() => openPage("about")}>
              {tr(lang, "about")}
            </button>
            <button onClick={() => openPage("help")}>
              {tr(lang, "helpCenter")}
            </button>
            <button onClick={() => openPage("contact")}>
              {tr(lang, "contact")}
            </button>
            <button onClick={() => openPage("terms")}>
              {tr(lang, "termsPrivacy")}
            </button>
          </div>
          <div className="footer-links">
            <h4>{lang === "bn" ? "ভাষা ও থিম" : "Preferences"}</h4>
            <button onClick={toggleLang}>
              <Globe size={14} />{" "}
              {lang === "en" ? "বাংলায় দেখুন" : "Switch to English"}
            </button>
            <button onClick={() => setDark(!dark)}>
              {dark ? tr(lang, "lightMode") : tr(lang, "darkMode")}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ProfilePage({ user, lang, onSave, onLogout }) {
  const [data, setData] = useState({
    name: user.name || "",
    phone: user.phone || "",
    address: user.address || "",
    bio: user.bio || "",
    dateOfBirth: user.dateOfBirth ? String(user.dateOfBirth).slice(0, 10) : "",
    guardianName: user.guardianName || "",
    guardianPhone: user.guardianPhone || "",
    guardianConsent: Boolean(user.guardianConsent),
  });

  return (
    <div className="narrow-page">
      <div className="page-head-clean">
        <div>
          <h1>{tr(lang, "profile")}</h1>
          <p>
            {user.email} · {user.verificationStatus}
          </p>
        </div>
        <button className="btn btn-soft" onClick={onLogout}>
          <LogOut size={15} /> {tr(lang, "signOut")}
        </button>
      </div>

      <form
        className="clean-card form-grid-clean"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(data);
        }}
      >
        <label>
          <span>{tr(lang, "fullName")} *</span>
          <input
            required
            value={data.name}
            onChange={(e) => setData({ ...data, name: e.target.value })}
          />
        </label>
        <label>
          <span>{tr(lang, "phone")}</span>
          <input
            value={data.phone}
            onChange={(e) => setData({ ...data, phone: e.target.value })}
          />
        </label>
        <label>
          <span>{tr(lang, "location")}</span>
          <input
            value={data.address}
            onChange={(e) => setData({ ...data, address: e.target.value })}
          />
        </label>
        <label>
          <span>{tr(lang, "dob")}</span>
          <input
            type="date"
            value={data.dateOfBirth}
            onChange={(e) => setData({ ...data, dateOfBirth: e.target.value })}
          />
        </label>
        <label className="span-2">
          <span>About You</span>
          <textarea
            rows="3"
            value={data.bio}
            onChange={(e) => setData({ ...data, bio: e.target.value })}
          />
        </label>
        {user.isMinor && (
          <>
            <label>
              <span>{tr(lang, "guardianName")}</span>
              <input
                value={data.guardianName}
                onChange={(e) =>
                  setData({ ...data, guardianName: e.target.value })
                }
              />
            </label>
            <label>
              <span>{tr(lang, "guardianPhone")}</span>
              <input
                value={data.guardianPhone}
                onChange={(e) =>
                  setData({ ...data, guardianPhone: e.target.value })
                }
              />
            </label>
            <label className="span-2 check-clean">
              <input
                type="checkbox"
                checked={data.guardianConsent}
                onChange={(e) =>
                  setData({ ...data, guardianConsent: e.target.checked })
                }
              />{" "}
              <span>{tr(lang, "guardianConsent")}</span>
            </label>
          </>
        )}
        <button className="btn btn-primary btn-lg span-2">
          {tr(lang, "save")}
        </button>
      </form>
    </div>
  );
}
