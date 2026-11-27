import { Router } from "express";
import QuickJob from "../models/QuickJob.js";
import QuickJobApplication from "../models/QuickJobApplication.js";
import Availability from "../models/Availability.js";
import Category from "../models/Category.js";
import Feedback from "../models/Feedback.js";
import User from "../models/User.js";
import { protect, optionalProtect, only } from "../middleware/auth.js";
import { computeAge } from "./auth.js";
import { notifyUser } from "../utils/notify.js";

const r = Router();

function norm(v = "") {
  return String(v).trim().toLowerCase();
}

function toMinutes(hhmm = "") {
  const [h, m] = String(hhmm).split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

function sameDay(d1, d2) {
  const a = new Date(d1);
  const b = new Date(d2);
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

function timeWindowsOverlap(startA, endA, startB, endB) {
  const s1 = toMinutes(startA);
  const e1 = toMinutes(endA);
  const s2 = toMinutes(startB);
  const e2 = toMinutes(endB);
  if (s1 === null || e1 === null || s2 === null || e2 === null) return false;
  return s1 < e2 && s2 < e1;
}

function endOfDay(dateInput) {
  const d = new Date(dateInput);
  d.setUTCHours(23, 59, 59, 999);
  return d;
}

async function expireStaleItems() {
  const now = new Date();
  await Promise.all([
    Availability.updateMany(
      { status: "active", expiresAt: { $lt: now } },
      { $set: { status: "expired" } },
    ),
    QuickJob.updateMany(
      {
        status: "published",
        $or: [
          { applicationDeadline: { $lt: now } },
          { workDate: { $lt: new Date(now.setUTCHours(0, 0, 0, 0)) } },
        ],
      },
      { $set: { status: "expired" } },
    ),
  ]);
}

function checkAgeEligibility(user, job) {
  if (user.isMinor) {
    if (!job.isMinorSafe || (job.minAge || 18) >= 18) {
      return {
        ok: false,
        reason: "This work opportunity is restricted to adults (18+).",
      };
    }
    if (!user.guardianConsent || !user.guardianPhone) {
      return {
        ok: false,
        reason: "Guardian details and consent are required for minors.",
      };
    }
  }
  const age = computeAge(user.dateOfBirth);
  if (age !== null && age < (job.minAge || 18)) {
    return {
      ok: false,
      reason: `Minimum age required for this work is ${job.minAge || 18}.`,
    };
  }
  return { ok: true };
}

async function hasConfirmedOverlap(userId, targetJob) {
  const acceptedApps = await QuickJobApplication.find({
    applicant: userId,
    status: "accepted",
    workerConfirmedJob: true,
    job: { $ne: targetJob._id },
  }).populate("job");

  for (const app of acceptedApps) {
    const j = app.job;
    if (!j || !["published", "filled", "in_progress"].includes(j.status))
      continue;
    if (
      sameDay(j.workDate, targetJob.workDate) &&
      timeWindowsOverlap(
        j.startTime,
        j.endTime,
        targetJob.startTime,
        targetJob.endTime,
      )
    ) {
      return j;
    }
  }
  return null;
}

// ---------------- AVAILABILITY ("I Am Available for Work") ----------------

r.post("/availability", protect, only("individual"), async (req, res) => {
  try {
    const {
      availableDate,
      startTime,
      endTime,
      preferredCategories = [],
      skills = [],
      preferredLocation,
      expectedPaymentBDT = 0,
      isNegotiable = true,
      intro = "",
      mode = "offline",
      isVisible = true,
    } = req.body;

    if (
      !availableDate ||
      !startTime ||
      !endTime ||
      !preferredLocation?.trim()
    ) {
      return res
        .status(400)
        .json({
          message: "Date, start time, end time and location are required.",
        });
    }
    const sMin = toMinutes(startTime);
    const eMin = toMinutes(endTime);
    if (sMin === null || eMin === null || sMin >= eMin) {
      return res
        .status(400)
        .json({ message: "End time must be later than start time." });
    }

    const expiresAt = endOfDay(availableDate);
    if (expiresAt < new Date()) {
      return res
        .status(400)
        .json({ message: "Availability date cannot be in the past." });
    }

    const avail = await Availability.create({
      user: req.user._id,
      availableDate: new Date(availableDate),
      startTime,
      endTime,
      preferredCategories: Array.isArray(preferredCategories)
        ? preferredCategories
        : [],
      skills: Array.isArray(skills) ? skills.filter(Boolean) : [],
      preferredLocation: preferredLocation.trim(),
      expectedPaymentBDT: Number(expectedPaymentBDT || 0),
      isNegotiable: Boolean(isNegotiable),
      intro,
      mode,
      isVisible: Boolean(isVisible),
      expiresAt,
    });

    res.status(201).json({ availability: avail });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

r.get("/availability/mine", protect, only("individual"), async (req, res) => {
  await expireStaleItems();
  const list = await Availability.find({ user: req.user._id }).sort({
    availableDate: 1,
  });
  res.json({ availabilities: list });
});

r.patch("/availability/:id", protect, only("individual"), async (req, res) => {
  try {
    const avail = await Availability.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!avail)
      return res.status(404).json({ message: "Availability entry not found." });

    const editable = [
      "startTime",
      "endTime",
      "preferredCategories",
      "skills",
      "preferredLocation",
      "expectedPaymentBDT",
      "isNegotiable",
      "intro",
      "mode",
      "isVisible",
    ];
    for (const f of editable) {
      if (req.body[f] !== undefined) avail[f] = req.body[f];
    }
    if (req.body.availableDate) {
      avail.availableDate = new Date(req.body.availableDate);
      avail.expiresAt = endOfDay(req.body.availableDate);
    }
    if (["active", "paused"].includes(req.body.status)) {
      if (req.body.status === "active" && avail.expiresAt < new Date()) {
        return res
          .status(400)
          .json({
            message:
              "Expired availability cannot be resumed. Please update the date.",
          });
      }
      avail.status = req.body.status;
    }

    await avail.save();
    res.json({ availability: avail });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

r.delete("/availability/:id", protect, only("individual"), async (req, res) => {
  const deleted = await Availability.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!deleted)
    return res.status(404).json({ message: "Availability entry not found." });
  res.json({ ok: true });
});

r.get("/availability/search", optionalProtect, async (req, res) => {
  try {
    await expireStaleItems();
    const { date, category, location, search, mode } = req.query;

    const q = {
      status: "active",
      isVisible: true,
      expiresAt: { $gte: new Date() },
    };
    if (category && category !== "all") q.preferredCategories = category;
    if (mode && mode !== "all") q.mode = { $in: [mode, "both"] };
    if (location) q.preferredLocation = new RegExp(location.trim(), "i");
    if (date) {
      const start = new Date(date);
      start.setUTCHours(0, 0, 0, 0);
      const end = endOfDay(date);
      q.availableDate = { $gte: start, $lte: end };
    }
    if (req.user) {
      q.user = { $ne: req.user._id, $nin: req.user.blockedUsers || [] };
    }

    let results = await Availability.find(q)
      .populate(
        "user",
        "name bio address avatarUrl averageRating reviewCount isVerified verificationStatus accountStatus blockedUsers isMinor",
      )
      .sort({ availableDate: 1 })
      .limit(80);

    results = results.filter((a) => {
      if (!a.user || a.user.accountStatus === "suspended") return false;
      if (
        req.user &&
        (a.user.blockedUsers || []).some(
          (id) => String(id) === String(req.user._id),
        )
      )
        return false;
      if (search) {
        const hay =
          `${a.user.name} ${a.skills.join(" ")} ${a.preferredLocation} ${a.intro}`.toLowerCase();
        if (!hay.includes(norm(search))) return false;
      }
      return true;
    });

    res.json({ availabilities: results });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ---------------- QUICK JOBS ("I Need Someone") ----------------

r.post("/", protect, only("individual", "organization"), async (req, res) => {
  try {
    const {
      title,
      category,
      description,
      workersNeeded = 1,
      workDate,
      startTime,
      endTime,
      location,
      mode = "offline",
      safePublicLocation = true,
      paymentAmountBDT = 0,
      isNegotiable = false,
      requiredSkills = [],
      experienceRequired = "",
      applicationDeadline,
      contactInstructions = "",
      minAge = 18,
      isMinorSafe = false,
      status = "published",
    } = req.body;

    if (
      !title?.trim() ||
      !category?.trim() ||
      !description?.trim() ||
      !workDate ||
      !startTime ||
      !endTime ||
      !location?.trim() ||
      !applicationDeadline
    ) {
      return res
        .status(400)
        .json({ message: "Please complete all required job fields." });
    }

    const sMin = toMinutes(startTime);
    const eMin = toMinutes(endTime);
    if (sMin === null || eMin === null || sMin >= eMin) {
      return res
        .status(400)
        .json({ message: "End time must be later than start time." });
    }

    const catDoc = await Category.findOne({ slug: category, isActive: true });
    const enforcedMinAge = Math.max(Number(minAge || 18), catDoc?.minAge || 18);
    const safeForMinor = Boolean(isMinorSafe) && enforcedMinAge < 18;

    const job = await QuickJob.create({
      poster: req.user._id,
      posterType:
        req.user.role === "organization" ? "organization" : "individual",
      title: title.trim(),
      category: category.trim(),
      description: description.trim(),
      workersNeeded: Math.max(1, Number(workersNeeded)),
      workDate: new Date(workDate),
      startTime,
      endTime,
      location: location.trim(),
      mode,
      safePublicLocation: Boolean(safePublicLocation),
      paymentAmountBDT: Number(paymentAmountBDT || 0),
      isNegotiable: Boolean(isNegotiable),
      requiredSkills: Array.isArray(requiredSkills)
        ? requiredSkills.filter(Boolean)
        : [],
      experienceRequired,
      applicationDeadline: new Date(applicationDeadline),
      contactInstructions,
      minAge: enforcedMinAge,
      isMinorSafe: safeForMinor,
      status: ["draft", "published"].includes(status) ? status : "published",
    });

    // Notify available users matching date, time, category, and location
    if (job.status === "published") {
      const start = new Date(workDate);
      start.setUTCHours(0, 0, 0, 0);
      const end = endOfDay(workDate);

      const candidates = await Availability.find({
        status: "active",
        isVisible: true,
        availableDate: { $gte: start, $lte: end },
        user: { $ne: req.user._id },
      }).populate("user", "isMinor");

      for (const avail of candidates) {
        if (!avail.user) continue;
        if (avail.user.isMinor && !job.isMinorSafe) continue;
        const timeFit = timeWindowsOverlap(
          avail.startTime,
          avail.endTime,
          job.startTime,
          job.endTime,
        );
        const catFit =
          !avail.preferredCategories.length ||
          avail.preferredCategories.includes(job.category);
        const locFit =
          norm(avail.preferredLocation).includes(norm(job.location)) ||
          norm(job.location).includes(norm(avail.preferredLocation));
        if (timeFit && (catFit || locFit)) {
          await notifyUser(
            avail.user._id,
            "Matching quick job available",
            `"${job.title}" in ${job.location} matches your availability.`,
            `/quick-jobs`,
          );
        }
      }
    }

    res.status(201).json({ job });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

r.get("/", optionalProtect, async (req, res) => {
  try {
    await expireStaleItems();
    const { category, location, date, search, mode, negotiable, mine } =
      req.query;

    const q = { moderationStatus: "approved" };
    if (mine === "true" && req.user) {
      q.poster = req.user._id;
    } else {
      q.status = "published";
    }
    if (category && category !== "all") q.category = category;
    if (mode && mode !== "all") q.mode = { $in: [mode, "both"] };
    if (negotiable === "true") q.isNegotiable = true;
    if (location) q.location = new RegExp(location.trim(), "i");
    if (date) {
      const start = new Date(date);
      start.setUTCHours(0, 0, 0, 0);
      q.workDate = { $gte: start, $lte: endOfDay(date) };
    }
    if (search) {
      q.$or = [
        { title: new RegExp(search.trim(), "i") },
        { description: new RegExp(search.trim(), "i") },
        { location: new RegExp(search.trim(), "i") },
        { requiredSkills: new RegExp(search.trim(), "i") },
      ];
    }
    if (req.user && mine !== "true") {
      q.poster = { $nin: req.user.blockedUsers || [] };
      // Protect minors from unsafe or adult-only work listings
      if (req.user.isMinor) {
        q.isMinorSafe = true;
        q.minAge = { $lt: 18 };
      }
    }

    const jobs = await QuickJob.find(q)
      .populate(
        "poster",
        "name role organizationProfile avatarUrl isVerified verificationStatus averageRating blockedUsers",
      )
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(100);

    const visible = jobs.filter((j) => {
      if (!j.poster) return false;
      if (
        req.user &&
        (j.poster.blockedUsers || []).some(
          (id) => String(id) === String(req.user._id),
        )
      )
        return false;
      return true;
    });

    res.json({ jobs: visible });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Personalized job recommendations based on active availability and skills
r.get("/recommendations", protect, only("individual"), async (req, res) => {
  try {
    await expireStaleItems();
    const myAvail = await Availability.find({
      user: req.user._id,
      status: "active",
      expiresAt: { $gte: new Date() },
    });

    const q = {
      status: "published",
      moderationStatus: "approved",
      poster: { $ne: req.user._id, $nin: req.user.blockedUsers || [] },
    };
    if (req.user.isMinor) {
      q.isMinorSafe = true;
      q.minAge = { $lt: 18 };
    }

    const jobs = await QuickJob.find(q)
      .populate(
        "poster",
        "name role organizationProfile isVerified verificationStatus averageRating",
      )
      .limit(80);

    const mySkillSet = new Set([
      ...(req.user.skills || []).map(norm),
      ...myAvail.flatMap((a) => a.skills.map(norm)),
    ]);

    const scored = jobs
      .map((job) => {
        let score = 0;
        for (const a of myAvail) {
          if (
            sameDay(a.availableDate, job.workDate) &&
            timeWindowsOverlap(
              a.startTime,
              a.endTime,
              job.startTime,
              job.endTime,
            )
          ) {
            score += 40;
          }
          if (a.preferredCategories.includes(job.category)) score += 20;
          if (
            norm(a.preferredLocation).includes(norm(job.location)) ||
            norm(job.location).includes(norm(a.preferredLocation))
          )
            score += 20;
          if (
            !a.expectedPaymentBDT ||
            job.isNegotiable ||
            job.paymentAmountBDT >= a.expectedPaymentBDT
          )
            score += 10;
        }
        if ((job.requiredSkills || []).some((s) => mySkillSet.has(norm(s))))
          score += 15;
        if (
          !myAvail.length &&
          req.user.address &&
          norm(job.location).includes(norm(req.user.address))
        )
          score += 15;

        return score > 0 ? { job, matchScore: Math.min(100, score) } : null;
      })
      .filter(Boolean);

    scored.sort((a, b) => b.matchScore - a.matchScore);
    res.json({ recommendations: scored });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Worker's own applications
r.get("/applications/mine", protect, only("individual"), async (req, res) => {
  const applications = await QuickJobApplication.find({
    applicant: req.user._id,
  })
    .populate({
      path: "job",
      populate: {
        path: "poster",
        select: "name role organizationProfile isVerified verificationStatus",
      },
    })
    .sort({ createdAt: -1 });
  res.json({ applications });
});

// Single quick job details + applications (poster sees applicants & auto-marks viewed)
r.get("/:id", optionalProtect, async (req, res) => {
  try {
    await expireStaleItems();
    const job = await QuickJob.findById(req.params.id)
      .populate(
        "poster",
        "name role organizationProfile address avatarUrl isVerified verificationStatus averageRating reviewCount",
      )
      .populate("selectedWorkers", "name avatarUrl averageRating isVerified");
    if (!job || job.moderationStatus === "removed") {
      return res.status(404).json({ message: "Quick job not found." });
    }

    let applications = [];
    let myApplication = null;
    const isPoster =
      req.user && String(job.poster._id) === String(req.user._id);

    if (isPoster) {
      await QuickJobApplication.updateMany(
        { job: job._id, status: "pending" },
        { $set: { status: "viewed" } },
      );
      applications = await QuickJobApplication.find({ job: job._id })
        .populate(
          "applicant",
          "name bio address skills categories avatarUrl averageRating reviewCount isVerified verificationStatus isMinor",
        )
        .sort({ createdAt: -1 });
    } else if (req.user) {
      myApplication = await QuickJobApplication.findOne({
        job: job._id,
        applicant: req.user._id,
      });
    }

    res.json({ job, applications, myApplication });
  } catch {
    res.status(400).json({ message: "Invalid job id." });
  }
});

// Poster searches matching available people for a specific quick job
r.get("/:id/matching-people", protect, async (req, res) => {
  try {
    await expireStaleItems();
    const job = await QuickJob.findById(req.params.id);
    if (!job || String(job.poster) !== String(req.user._id)) {
      return res.status(404).json({ message: "Quick job not found." });
    }

    const start = new Date(job.workDate);
    start.setUTCHours(0, 0, 0, 0);

    const avails = await Availability.find({
      status: "active",
      isVisible: true,
      availableDate: { $gte: start, $lte: endOfDay(job.workDate) },
      user: { $ne: req.user._id, $nin: req.user.blockedUsers || [] },
    }).populate(
      "user",
      "name bio address skills avatarUrl averageRating reviewCount isVerified isMinor dateOfBirth guardianConsent guardianPhone accountStatus",
    );

    const matches = avails
      .filter((a) => {
        if (!a.user || a.user.accountStatus === "suspended") return false;
        if (!checkAgeEligibility(a.user, job).ok) return false;
        return timeWindowsOverlap(
          a.startTime,
          a.endTime,
          job.startTime,
          job.endTime,
        );
      })
      .map((a) => {
        let score = 50;
        if (a.preferredCategories.includes(job.category)) score += 20;
        if (
          norm(a.preferredLocation).includes(norm(job.location)) ||
          norm(job.location).includes(norm(a.preferredLocation))
        )
          score += 20;
        if (
          (job.requiredSkills || []).some((s) =>
            a.skills.map(norm).includes(norm(s)),
          )
        )
          score += 10;
        return { availability: a, matchScore: Math.min(100, score) };
      });

    matches.sort((a, b) => b.matchScore - a.matchScore);
    res.json({ matches });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Apply for a quick job
r.post("/:id/apply", protect, only("individual"), async (req, res) => {
  try {
    await expireStaleItems();
    const job = await QuickJob.findById(req.params.id);
    if (
      !job ||
      job.status !== "published" ||
      job.moderationStatus !== "approved"
    ) {
      return res
        .status(404)
        .json({ message: "This job is no longer open for applications." });
    }
    if (String(job.poster) === String(req.user._id)) {
      return res
        .status(400)
        .json({ message: "You cannot apply to your own job post." });
    }
    if (
      (req.user.blockedUsers || []).some(
        (id) => String(id) === String(job.poster),
      )
    ) {
      return res
        .status(403)
        .json({ message: "Action unavailable for blocked users." });
    }

    const ageCheck = checkAgeEligibility(req.user, job);
    if (!ageCheck.ok) return res.status(403).json({ message: ageCheck.reason });

    const overlap = await hasConfirmedOverlap(req.user._id, job);
    if (overlap) {
      return res.status(409).json({
        message: `You already have a confirmed job ("${overlap.title}") overlapping this date and time.`,
      });
    }

    const application = await QuickJobApplication.create({
      job: job._id,
      applicant: req.user._id,
      message: req.body.message || "",
      expectedPaymentBDT: req.body.expectedPaymentBDT
        ? Number(req.body.expectedPaymentBDT)
        : undefined,
    });

    await notifyUser(
      job.poster,
      "New quick job application",
      `${req.user.name} applied for "${job.title}".`,
      `/quick-jobs`,
    );
    res.status(201).json({ application });
  } catch (e) {
    res.status(e.code === 11000 ? 409 : 400).json({
      message:
        e.code === 11000 ? "You have already applied for this job." : e.message,
    });
  }
});

// Poster shortlists / accepts / rejects, or applicant withdraws
r.patch("/applications/:appId/status", protect, async (req, res) => {
  try {
    const { status } = req.body;
    const app = await QuickJobApplication.findById(req.params.appId).populate(
      "job",
    );
    if (!app || !app.job)
      return res.status(404).json({ message: "Application not found." });

    const job = app.job;
    const isPoster = String(job.poster) === String(req.user._id);
    const isApplicant = String(app.applicant) === String(req.user._id);

    if (status === "withdrawn") {
      if (!isApplicant)
        return res
          .status(403)
          .json({ message: "Only the applicant can withdraw." });
      if (["completed", "rejected"].includes(app.status)) {
        return res
          .status(400)
          .json({ message: "Cannot withdraw at this stage." });
      }
      app.status = "withdrawn";
      app.workerConfirmedJob = false;
      await app.save();

      job.selectedWorkers = (job.selectedWorkers || []).filter(
        (id) => String(id) !== String(req.user._id),
      );
      if (
        job.status === "filled" &&
        job.selectedWorkers.length < job.workersNeeded
      ) {
        job.status = "published";
      }
      await job.save();
      return res.json({ application: app, job });
    }

    if (!isPoster)
      return res
        .status(403)
        .json({ message: "Only the job poster can update applicant status." });
    if (!["shortlisted", "accepted", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid status update." });
    }

    if (status === "accepted") {
      if (!["published", "filled"].includes(job.status)) {
        return res
          .status(409)
          .json({ message: "Job is not open for selecting workers." });
      }
      const alreadySelected = (job.selectedWorkers || []).some(
        (id) => String(id) === String(app.applicant),
      );
      if (
        !alreadySelected &&
        (job.selectedWorkers || []).length >= job.workersNeeded
      ) {
        return res
          .status(409)
          .json({ message: "Required number of workers already selected." });
      }
      const overlap = await hasConfirmedOverlap(app.applicant, job);
      if (overlap) {
        return res
          .status(409)
          .json({
            message: "This applicant already confirmed an overlapping job.",
          });
      }

      if (!alreadySelected) job.selectedWorkers.push(app.applicant);
      if (job.selectedWorkers.length >= job.workersNeeded)
        job.status = "filled";
      await job.save();

      await notifyUser(
        app.applicant,
        "Selected for quick job",
        `You were selected for "${job.title}". Please confirm your participation.`,
        `/quick-jobs`,
      );
    } else if (status === "rejected") {
      job.selectedWorkers = (job.selectedWorkers || []).filter(
        (id) => String(id) !== String(app.applicant),
      );
      if (
        job.status === "filled" &&
        job.selectedWorkers.length < job.workersNeeded
      )
        job.status = "published";
      await job.save();
      await notifyUser(
        app.applicant,
        "Application update",
        `Your application for "${job.title}" was not selected.`,
      );
    } else if (status === "shortlisted") {
      await notifyUser(
        app.applicant,
        "Application shortlisted",
        `You were shortlisted for "${job.title}".`,
      );
    }

    app.status = status;
    await app.save();
    res.json({ application: app, job });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Selected worker confirms the job (prevents overlapping confirmed jobs)
r.post(
  "/applications/:appId/confirm",
  protect,
  only("individual"),
  async (req, res) => {
    try {
      const app = await QuickJobApplication.findById(req.params.appId).populate(
        "job",
      );
      if (!app || String(app.applicant) !== String(req.user._id)) {
        return res.status(404).json({ message: "Application not found." });
      }
      if (app.status !== "accepted") {
        return res
          .status(400)
          .json({ message: "Only accepted applications can be confirmed." });
      }

      const overlap = await hasConfirmedOverlap(req.user._id, app.job);
      if (overlap) {
        return res.status(409).json({
          message: `Cannot confirm: overlaps with your confirmed job "${overlap.title}".`,
        });
      }

      app.workerConfirmedJob = true;
      await app.save();

      await notifyUser(
        app.job.poster,
        "Worker confirmed job",
        `${req.user.name} confirmed "${app.job.title}".`,
      );
      res.json({ application: app });
    } catch (e) {
      res.status(400).json({ message: e.message });
    }
  },
);

// Poster updates job lifecycle status (publish draft, in_progress, cancelled, completed)
r.patch("/:id/status", protect, async (req, res) => {
  try {
    const { status } = req.body;
    const job = await QuickJob.findById(req.params.id);
    if (!job || String(job.poster) !== String(req.user._id)) {
      return res.status(404).json({ message: "Quick job not found." });
    }

    if (status === "published" && job.status === "draft") {
      job.status = "published";
    } else if (
      status === "in_progress" &&
      ["published", "filled"].includes(job.status)
    ) {
      job.status = "in_progress";
    } else if (
      status === "cancelled" &&
      ["draft", "published", "filled"].includes(job.status)
    ) {
      job.status = "cancelled";
    } else if (
      status === "completed" &&
      ["published", "filled", "in_progress"].includes(job.status)
    ) {
      await QuickJobApplication.updateMany(
        { job: job._id, status: "accepted" },
        { $set: { posterMarkedCompleted: true } },
      );
      job.status = "in_progress";
      for (const workerId of job.selectedWorkers || []) {
        await notifyUser(
          workerId,
          "Confirm work completion",
          `The poster marked "${job.title}" as completed. Please confirm completion.`,
        );
      }
    } else {
      return res
        .status(400)
        .json({ message: "Invalid job status transition." });
    }

    await job.save();
    res.json({ job });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Worker confirms completion -> finalizes application & job when all selected workers confirm
r.post(
  "/applications/:appId/complete",
  protect,
  only("individual"),
  async (req, res) => {
    try {
      const app = await QuickJobApplication.findById(req.params.appId).populate(
        "job",
      );
      if (!app || String(app.applicant) !== String(req.user._id)) {
        return res.status(404).json({ message: "Application not found." });
      }
      if (app.status !== "accepted") {
        return res
          .status(400)
          .json({ message: "Only accepted work can be marked complete." });
      }

      app.workerConfirmedCompleted = true;
      if (app.posterMarkedCompleted) {
        app.status = "completed";
      }
      await app.save();

      const remaining = await QuickJobApplication.countDocuments({
        job: app.job._id,
        status: "accepted",
      });
      if (remaining === 0 && app.posterMarkedCompleted) {
        app.job.status = "completed";
        app.job.completedAt = new Date();
        await app.job.save();
      }

      await notifyUser(
        app.job.poster,
        "Worker confirmed completion",
        `${req.user.name} confirmed completion for "${app.job.title}".`,
      );
      res.json({ application: app, job: app.job });
    } catch (e) {
      res.status(400).json({ message: e.message });
    }
  },
);

// Poster updates payment status for a worker
r.patch("/applications/:appId/payment", protect, async (req, res) => {
  const { paymentStatus } = req.body;
  const app = await QuickJobApplication.findById(req.params.appId).populate(
    "job",
  );
  if (!app || String(app.job.poster) !== String(req.user._id)) {
    return res.status(404).json({ message: "Application not found." });
  }
  if (!["pending", "marked_paid", "not_applicable"].includes(paymentStatus)) {
    return res.status(400).json({ message: "Invalid payment status." });
  }
  app.paymentStatus = paymentStatus;
  await app.save();
  await notifyUser(
    app.applicant,
    "Payment status updated",
    `Payment status for "${app.job.title}" is now "${paymentStatus.replace("_", " ")}".`,
  );
  res.json({ application: app });
});

// Bidirectional review on completed quick job
r.post("/:id/review", protect, async (req, res) => {
  try {
    const { revieweeId, rating, comment = "" } = req.body;
    const job = await QuickJob.findById(req.params.id);
    if (!job || !["completed", "in_progress"].includes(job.status)) {
      return res
        .status(400)
        .json({ message: "Reviews are available after job completion." });
    }

    const isPoster = String(job.poster) === String(req.user._id);
    let targetReviewee = revieweeId;

    if (isPoster) {
      const completedApp = await QuickJobApplication.findOne({
        job: job._id,
        applicant: targetReviewee,
        status: "completed",
      });
      if (!completedApp)
        return res
          .status(400)
          .json({
            message: "You can only review workers who completed this job.",
          });
    } else {
      const myCompleted = await QuickJobApplication.findOne({
        job: job._id,
        applicant: req.user._id,
        status: "completed",
      });
      if (!myCompleted)
        return res
          .status(403)
          .json({
            message: "Only completed workers can review the job poster.",
          });
      targetReviewee = job.poster;
    }

    const feedback = await Feedback.create({
      targetType: "quick_job",
      targetId: job._id,
      reviewer: req.user._id,
      reviewee: targetReviewee,
      rating: Number(rating),
      comment,
    });

    const stats = await Feedback.aggregate([
      { $match: { reviewee: feedback.reviewee } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    await User.findByIdAndUpdate(feedback.reviewee, {
      averageRating: +(stats[0]?.avg || 0).toFixed(2),
      reviewCount: stats[0]?.count || 0,
    });

    res.status(201).json({ review: feedback });
  } catch (e) {
    res
      .status(400)
      .json({
        message:
          e.code === 11000 ? "You already submitted this review." : e.message,
      });
  }
});

export default r;
