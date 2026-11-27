import { Router } from "express";
import User from "../models/User.js";
import Category from "../models/Category.js";
import LearningSession from "../models/LearningSession.js";
import CreditTransaction from "../models/CreditTransaction.js";
import PaymentRecord from "../models/PaymentRecord.js";
import Feedback from "../models/Feedback.js";
import { protect, optionalProtect, only } from "../middleware/auth.js";
import { notifyUser } from "../utils/notify.js";

const r = Router();

function normalize(str = "") {
  return String(str).trim().toLowerCase();
}

function skillsOverlap(skillA, skillB) {
  const a = normalize(skillA.skillName);
  const b = normalize(skillB.skillName);
  if (!a || !b) return false;
  if (a.includes(b) || b.includes(a)) return true;
  return (
    normalize(skillA.category) &&
    normalize(skillA.category) === normalize(skillB.category)
  );
}

function modesCompatible(modeA = "both", modeB = "both") {
  return modeA === "both" || modeB === "both" || modeA === modeB;
}

async function refundPendingCredits(session) {
  if (
    session.paymentType !== "credits" ||
    session.creditsAmount <= 0 ||
    session.creditsSettled
  )
    return;
  const refundKey = `${session._id}_${session.learner}_refund`;
  const existing = await CreditTransaction.findOne({ uniqueKey: refundKey });
  if (existing) return;

  const updatedLearner = await User.findOneAndUpdate(
    { _id: session.learner, pendingCredits: { $gte: session.creditsAmount } },
    {
      $inc: {
        creditBalance: session.creditsAmount,
        pendingCredits: -session.creditsAmount,
      },
    },
    { new: true },
  );
  if (!updatedLearner) return;

  await CreditTransaction.create({
    user: session.learner,
    counterparty: session.teacher,
    session: session._id,
    type: "refund",
    amount: session.creditsAmount,
    balanceAfter: updatedLearner.creditBalance,
    description: `Refunded ${session.creditsAmount} Time Credits for "${session.skillName}"`,
    descriptionBn: `"${session.skillName}" সেশনের জন্য ${session.creditsAmount} টাইম ক্রেডিট ফেরত দেওয়া হয়েছে`,
    uniqueKey: refundKey,
  });
}

// Get active categories for skill exchange (and general lookup)
r.get("/categories", async (req, res) => {
  const filter = { isActive: true };
  if (req.query.type) filter.type = req.query.type;
  const categories = await Category.find(filter).sort({ name: 1 });
  res.json({ categories });
});

// Add / update / remove "Skills I Can Teach"
r.post("/skills/teach", protect, only("individual"), async (req, res) => {
  try {
    const {
      skillName,
      category,
      experienceLevel,
      description,
      teachingMethod,
      availableTimes,
      mode,
      location,
      portfolioUrl,
      pricingType,
      paidRateBDT,
    } = req.body;

    if (!skillName?.trim() || !category?.trim()) {
      return res
        .status(400)
        .json({ message: "Skill name and category are required." });
    }
    const rate = Number(paidRateBDT || 0);
    if (
      ["paid", "credits_and_paid"].includes(pricingType) &&
      (!Number.isFinite(rate) || rate <= 0)
    ) {
      return res
        .status(400)
        .json({ message: "Provide a valid BDT rate for paid sessions." });
    }

    req.user.teachSkills.push({
      skillName: skillName.trim(),
      category: category.trim(),
      experienceLevel: experienceLevel || "intermediate",
      description: description || "",
      teachingMethod: teachingMethod || "",
      availableTimes: Array.isArray(availableTimes)
        ? availableTimes.filter(Boolean)
        : [],
      mode: mode || "both",
      location: location || req.user.address || "",
      portfolioUrl: portfolioUrl || "",
      pricingType: pricingType || "credits",
      paidRateBDT: ["paid", "credits_and_paid"].includes(pricingType)
        ? rate
        : 0,
    });

    await req.user.save();
    res.status(201).json({ teachSkills: req.user.teachSkills });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

r.patch(
  "/skills/teach/:skillId",
  protect,
  only("individual"),
  async (req, res) => {
    try {
      const item = req.user.teachSkills.id(req.params.skillId);
      if (!item)
        return res.status(404).json({ message: "Teaching skill not found." });

      const fields = [
        "skillName",
        "category",
        "experienceLevel",
        "description",
        "teachingMethod",
        "availableTimes",
        "mode",
        "location",
        "portfolioUrl",
        "pricingType",
        "paidRateBDT",
      ];
      for (const f of fields) {
        if (req.body[f] !== undefined) item[f] = req.body[f];
      }
      await req.user.save();
      res.json({ teachSkills: req.user.teachSkills });
    } catch (e) {
      res.status(400).json({ message: e.message });
    }
  },
);

r.delete(
  "/skills/teach/:skillId",
  protect,
  only("individual"),
  async (req, res) => {
    const item = req.user.teachSkills.id(req.params.skillId);
    if (!item)
      return res.status(404).json({ message: "Teaching skill not found." });
    item.deleteOne();
    await req.user.save();
    res.json({ teachSkills: req.user.teachSkills });
  },
);

// Add / update / remove "Skills I Want to Learn"
r.post("/skills/learn", protect, only("individual"), async (req, res) => {
  try {
    const {
      skillName,
      category,
      currentLevel,
      preferredMode,
      preferredTimes,
      location,
      notes,
    } = req.body;
    if (!skillName?.trim() || !category?.trim()) {
      return res
        .status(400)
        .json({ message: "Skill name and category are required." });
    }

    req.user.learnSkills.push({
      skillName: skillName.trim(),
      category: category.trim(),
      currentLevel: currentLevel || "beginner",
      preferredMode: preferredMode || "both",
      preferredTimes: Array.isArray(preferredTimes)
        ? preferredTimes.filter(Boolean)
        : [],
      location: location || req.user.address || "",
      notes: notes || "",
    });

    await req.user.save();
    res.status(201).json({ learnSkills: req.user.learnSkills });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

r.patch(
  "/skills/learn/:skillId",
  protect,
  only("individual"),
  async (req, res) => {
    try {
      const item = req.user.learnSkills.id(req.params.skillId);
      if (!item)
        return res.status(404).json({ message: "Learning skill not found." });

      const fields = [
        "skillName",
        "category",
        "currentLevel",
        "preferredMode",
        "preferredTimes",
        "location",
        "notes",
      ];
      for (const f of fields) {
        if (req.body[f] !== undefined) item[f] = req.body[f];
      }
      await req.user.save();
      res.json({ learnSkills: req.user.learnSkills });
    } catch (e) {
      res.status(400).json({ message: e.message });
    }
  },
);

r.delete(
  "/skills/learn/:skillId",
  protect,
  only("individual"),
  async (req, res) => {
    const item = req.user.learnSkills.id(req.params.skillId);
    if (!item)
      return res.status(404).json({ message: "Learning skill not found." });
    item.deleteOne();
    await req.user.save();
    res.json({ learnSkills: req.user.learnSkills });
  },
);

// Explore teachers
r.get("/teachers", optionalProtect, async (req, res) => {
  try {
    const { search, category, mode, pricingType, location, level } = req.query;
    const q = {
      role: { $in: ["individual", "customer", "provider"] },
      accountStatus: { $ne: "suspended" },
      "teachSkills.0": { $exists: true },
    };

    if (req.user) {
      const blockedIds = req.user.blockedUsers || [];
      q._id = { $ne: req.user._id, $nin: blockedIds };
      q.blockedUsers = { $ne: req.user._id };
    }

    const candidates = await User.find(q)
      .select(
        "name bio address avatarUrl teachSkills learnSkills averageRating reviewCount isVerified verificationStatus",
      )
      .limit(100);

    const teachers = candidates
      .map((t) => {
        const filteredSkills = (t.teachSkills || []).filter((s) => {
          if (category && category !== "all" && s.category !== category)
            return false;
          if (mode && mode !== "all" && !modesCompatible(s.mode, mode))
            return false;
          if (
            pricingType &&
            pricingType !== "all" &&
            s.pricingType !== pricingType
          )
            return false;
          if (level && level !== "all" && s.experienceLevel !== level)
            return false;
          if (
            location &&
            !normalize(s.location || t.address).includes(normalize(location))
          )
            return false;
          if (search) {
            const hay =
              `${t.name} ${s.skillName} ${s.description} ${s.location} ${t.address}`.toLowerCase();
            if (!hay.includes(normalize(search))) return false;
          }
          return true;
        });
        if (!filteredSkills.length) return null;
        return { ...t.toObject(), matchedSkills: filteredSkills };
      })
      .filter(Boolean);

    res.json({ teachers });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Single teacher public profile + reviews
r.get("/teachers/:id", optionalProtect, async (req, res) => {
  try {
    const teacher = await User.findById(req.params.id).select(
      "name bio address avatarUrl teachSkills learnSkills averageRating reviewCount isVerified verificationStatus accountStatus blockedUsers",
    );
    if (!teacher || teacher.accountStatus === "suspended") {
      return res.status(404).json({ message: "Teacher profile not found." });
    }
    if (
      req.user &&
      ((teacher.blockedUsers || []).some(
        (id) => String(id) === String(req.user._id),
      ) ||
        (req.user.blockedUsers || []).some(
          (id) => String(id) === String(teacher._id),
        ))
    ) {
      return res.status(403).json({ message: "Profile unavailable." });
    }
    const reviews = await Feedback.find({
      reviewee: teacher._id,
      targetType: "session",
    })
      .populate("reviewer", "name avatarUrl")
      .sort({ createdAt: -1 })
      .limit(30);
    res.json({ teacher, reviews });
  } catch (e) {
    res.status(400).json({ message: "Invalid teacher id." });
  }
});

// Mutual & preference-based skill matching
r.get("/matches", protect, only("individual"), async (req, res) => {
  try {
    const myLearn = req.user.learnSkills || [];
    const myTeach = req.user.teachSkills || [];
    if (!myLearn.length) return res.json({ matches: [] });

    const candidates = await User.find({
      _id: { $ne: req.user._id, $nin: req.user.blockedUsers || [] },
      blockedUsers: { $ne: req.user._id },
      role: { $in: ["individual", "customer", "provider"] },
      accountStatus: { $ne: "suspended" },
      "teachSkills.0": { $exists: true },
    }).select(
      "name bio address avatarUrl teachSkills learnSkills averageRating reviewCount isVerified verificationStatus",
    );

    const matches = [];
    for (const other of candidates) {
      const theyTeachMe = [];
      for (const want of myLearn) {
        for (const offer of other.teachSkills || []) {
          if (skillsOverlap(want, offer)) {
            theyTeachMe.push({ want, offer });
          }
        }
      }
      if (!theyTeachMe.length) continue;

      const iTeachThem = [];
      for (const theirWant of other.learnSkills || []) {
        for (const myOffer of myTeach) {
          if (skillsOverlap(theirWant, myOffer)) {
            iTeachThem.push({ theirWant, myOffer });
          }
        }
      }

      const isMutualMatch = iTeachThem.length > 0;
      let score = 40;
      if (isMutualMatch) score += 35;

      const bestPair = theyTeachMe[0];
      if (modesCompatible(bestPair.want.preferredMode, bestPair.offer.mode))
        score += 10;

      const myLoc = normalize(bestPair.want.location || req.user.address);
      const theirLoc = normalize(bestPair.offer.location || other.address);
      if (
        myLoc &&
        theirLoc &&
        (myLoc.includes(theirLoc) || theirLoc.includes(myLoc))
      )
        score += 10;

      const myTimes = (bestPair.want.preferredTimes || []).map(normalize);
      const theirTimes = (bestPair.offer.availableTimes || []).map(normalize);
      if (myTimes.some((t) => theirTimes.includes(t))) score += 10;

      matches.push({
        teacher: other,
        isMutualMatch,
        matchScore: Math.min(100, score),
        theyTeachMe: theyTeachMe.map((p) => p.offer),
        iTeachThem: iTeachThem.map((p) => p.myOffer),
      });
    }

    matches.sort(
      (a, b) =>
        Number(b.isMutualMatch) - Number(a.isMutualMatch) ||
        b.matchScore - a.matchScore,
    );
    res.json({ matches });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Send learning request
r.post("/sessions", protect, only("individual"), async (req, res) => {
  try {
    const {
      teacherId,
      skillId,
      mode = "online",
      location = "",
      safePublicLocationConfirmed = false,
      scheduledDate,
      startTime,
      endTime = "",
      durationMinutes = 60,
      paymentType = "credits",
      message = "",
    } = req.body;

    if (!teacherId || !skillId || !scheduledDate || !startTime) {
      return res
        .status(400)
        .json({ message: "Teacher, skill, date and start time are required." });
    }
    if (String(teacherId) === String(req.user._id)) {
      return res
        .status(400)
        .json({ message: "You cannot book a learning session with yourself." });
    }

    const duration = Number(durationMinutes);
    if (!Number.isFinite(duration) || duration < 30 || duration > 240) {
      return res
        .status(400)
        .json({
          message: "Session duration must be between 30 and 240 minutes.",
        });
    }

    const teacher = await User.findById(teacherId);
    if (!teacher || teacher.accountStatus === "suspended") {
      return res.status(404).json({ message: "Teacher not found." });
    }
    if (
      (teacher.blockedUsers || []).some(
        (id) => String(id) === String(req.user._id),
      ) ||
      (req.user.blockedUsers || []).some(
        (id) => String(id) === String(teacherId),
      )
    ) {
      return res
        .status(403)
        .json({ message: "Cannot send request to this user." });
    }

    const skill = teacher.teachSkills.id(skillId);
    if (!skill)
      return res
        .status(404)
        .json({ message: "Selected teaching skill not found." });

    if (mode === "offline") {
      if (!location.trim())
        return res
          .status(400)
          .json({ message: "Location is required for offline sessions." });
      if (!safePublicLocationConfirmed) {
        return res
          .status(400)
          .json({
            message:
              "Please confirm a safe, public meeting location for offline sessions.",
          });
      }
      if (
        req.user.isMinor &&
        (!req.user.guardianConsent || !req.user.guardianPhone)
      ) {
        return res
          .status(403)
          .json({
            message:
              "Guardian details and consent are required for minors attending offline sessions.",
          });
      }
    }

    // Validate pricing option compatibility
    const allowedMap = {
      free: ["free"],
      credits: ["credits"],
      paid: ["paid"],
      credits_and_paid: ["credits", "paid"],
    };
    if (!(allowedMap[skill.pricingType] || []).includes(paymentType)) {
      return res
        .status(400)
        .json({
          message: `This skill only supports ${skill.pricingType.replace(/_/g, " ")} sessions.`,
        });
    }

    // 1 minute = 1 Time Credit (30 min = 30, 60 min = 60)
    let creditsAmount = 0;
    let paidAmountBDT = 0;
    let platformCommissionBDT = 0;
    let paymentStatus = "not_applicable";

    if (paymentType === "credits") {
      creditsAmount = Math.round(duration);
      const updatedLearner = await User.findOneAndUpdate(
        { _id: req.user._id, creditBalance: { $gte: creditsAmount } },
        {
          $inc: {
            creditBalance: -creditsAmount,
            pendingCredits: creditsAmount,
          },
        },
        { new: true },
      );
      if (!updatedLearner) {
        return res
          .status(400)
          .json({
            message: `Insufficient Time Credits. You need ${creditsAmount} credits for this session.`,
          });
      }
    } else if (paymentType === "paid") {
      paidAmountBDT = Math.max(
        1,
        Math.round((skill.paidRateBDT || 0) * (duration / 60)),
      );
      const commissionPct = Number(
        process.env.PLATFORM_COMMISSION_PERCENT || 5,
      );
      platformCommissionBDT = +((paidAmountBDT * commissionPct) / 100).toFixed(
        2,
      );
      paymentStatus = "pending";
    }

    let session;
    try {
      session = await LearningSession.create({
        learner: req.user._id,
        teacher: teacher._id,
        skillId: skill._id,
        skillName: skill.skillName,
        category: skill.category,
        mode,
        location: mode === "offline" ? location.trim() : "Online",
        safePublicLocationConfirmed:
          mode === "offline" ? Boolean(safePublicLocationConfirmed) : true,
        scheduledDate: new Date(scheduledDate),
        startTime,
        endTime,
        durationMinutes: duration,
        paymentType,
        creditsAmount,
        paidAmountBDT,
        platformCommissionBDT,
        paymentStatus,
        message,
      });
    } catch (err) {
      // Roll back credit hold if session creation fails
      if (paymentType === "credits" && creditsAmount > 0) {
        await User.findByIdAndUpdate(req.user._id, {
          $inc: {
            creditBalance: creditsAmount,
            pendingCredits: -creditsAmount,
          },
        });
      }
      throw err;
    }

    if (paymentType === "credits") {
      const freshLearner = await User.findById(req.user._id).select(
        "creditBalance",
      );
      await CreditTransaction.create({
        user: req.user._id,
        counterparty: teacher._id,
        session: session._id,
        type: "pending_hold",
        amount: creditsAmount,
        balanceAfter: freshLearner.creditBalance,
        description: `Held ${creditsAmount} Time Credits for "${skill.skillName}" request`,
        descriptionBn: `"${skill.skillName}" শেখার অনুরোধের জন্য ${creditsAmount} টাইম ক্রেডিট হোল্ড করা হয়েছে`,
        uniqueKey: `${session._id}_${req.user._id}_hold`,
      });
    }

    await notifyUser(
      teacher._id,
      "New learning request",
      `${req.user.name} requested a ${duration}-minute ${paymentType} session for "${skill.skillName}".`,
      `/skill-exchange`,
    );

    res.status(201).json({ session });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// List user's sessions (as learner or teacher)
r.get("/sessions", protect, async (req, res) => {
  try {
    const roleFilter = req.query.role;
    let q = { $or: [{ learner: req.user._id }, { teacher: req.user._id }] };
    if (roleFilter === "learner") q = { learner: req.user._id };
    if (roleFilter === "teacher") q = { teacher: req.user._id };

    const sessions = await LearningSession.find(q)
      .populate("learner", "name avatarUrl averageRating isVerified")
      .populate("teacher", "name avatarUrl averageRating isVerified")
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ sessions });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Teacher accepts or rejects a learning request
r.patch("/sessions/:id/respond", protect, async (req, res) => {
  try {
    const { action, rejectionReason = "" } = req.body;
    const session = await LearningSession.findById(req.params.id);
    if (!session)
      return res.status(404).json({ message: "Session not found." });
    if (String(session.teacher) !== String(req.user._id)) {
      return res
        .status(403)
        .json({ message: "Only the teacher can respond to this request." });
    }
    if (session.status !== "requested") {
      return res
        .status(409)
        .json({ message: "This request has already been processed." });
    }

    if (action === "accept") {
      session.status = "accepted";
      await session.save();
      await notifyUser(
        session.learner,
        "Learning request accepted",
        `${req.user.name} accepted your "${session.skillName}" request.`,
      );
    } else if (action === "reject") {
      session.status = "rejected";
      session.rejectionReason = rejectionReason;
      await session.save();
      await refundPendingCredits(session);
      await notifyUser(
        session.learner,
        "Learning request declined",
        `${req.user.name} declined your "${session.skillName}" request.`,
      );
    } else {
      return res
        .status(400)
        .json({ message: "Action must be accept or reject." });
    }

    res.json({ session });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Cancel or start a session
r.patch("/sessions/:id/status", protect, async (req, res) => {
  try {
    const { status } = req.body;
    const session = await LearningSession.findById(req.params.id);
    if (!session)
      return res.status(404).json({ message: "Session not found." });

    const isLearner = String(session.learner) === String(req.user._id);
    const isTeacher = String(session.teacher) === String(req.user._id);
    if (!isLearner && !isTeacher)
      return res.status(403).json({ message: "Access denied." });

    if (status === "in_progress" && session.status === "accepted") {
      session.status = "in_progress";
      await session.save();
    } else if (
      status === "cancelled" &&
      ["requested", "accepted"].includes(session.status)
    ) {
      session.status = "cancelled";
      await session.save();
      await refundPendingCredits(session);
      const otherId = isLearner ? session.teacher : session.learner;
      await notifyUser(
        otherId,
        "Session cancelled",
        `${req.user.name} cancelled the "${session.skillName}" session.`,
      );
    } else {
      return res.status(400).json({ message: "Invalid status transition." });
    }

    res.json({ session });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Both participants confirm completion before credits/payments settle
r.post("/sessions/:id/confirm-completion", protect, async (req, res) => {
  try {
    const session = await LearningSession.findById(req.params.id);
    if (!session)
      return res.status(404).json({ message: "Session not found." });

    const isLearner = String(session.learner) === String(req.user._id);
    const isTeacher = String(session.teacher) === String(req.user._id);
    if (!isLearner && !isTeacher)
      return res.status(403).json({ message: "Access denied." });

    if (!["accepted", "in_progress"].includes(session.status)) {
      return res
        .status(400)
        .json({
          message: "Only accepted or active sessions can be confirmed.",
        });
    }

    if (isLearner) session.learnerConfirmed = true;
    if (isTeacher) session.teacherConfirmed = true;
    if (session.status === "accepted") session.status = "in_progress";
    await session.save();

    // Only finalize when BOTH parties have confirmed
    if (session.learnerConfirmed && session.teacherConfirmed) {
      const finalized = await LearningSession.findOneAndUpdate(
        { _id: session._id, creditsSettled: false },
        {
          $set: {
            creditsSettled: true,
            status: "completed",
            completedAt: new Date(),
            paymentStatus:
              session.paymentType === "paid" ? "recorded" : "not_applicable",
          },
        },
        { new: true },
      );

      if (finalized) {
        if (
          finalized.paymentType === "credits" &&
          finalized.creditsAmount > 0
        ) {
          const amount = finalized.creditsAmount;

          const updatedLearner = await User.findOneAndUpdate(
            { _id: finalized.learner, pendingCredits: { $gte: amount } },
            { $inc: { pendingCredits: -amount, spentCredits: amount } },
            { new: true },
          );
          if (updatedLearner) {
            await CreditTransaction.create({
              user: finalized.learner,
              counterparty: finalized.teacher,
              session: finalized._id,
              type: "spent",
              amount,
              balanceAfter: updatedLearner.creditBalance,
              description: `Spent ${amount} Time Credits for "${finalized.skillName}"`,
              descriptionBn: `"${finalized.skillName}" শেখার জন্য ${amount} টাইম ক্রেডিট খরচ হয়েছে`,
              uniqueKey: `${finalized._id}_${finalized.learner}_spent`,
            });
          }

          const updatedTeacher = await User.findByIdAndUpdate(
            finalized.teacher,
            { $inc: { creditBalance: amount, earnedCredits: amount } },
            { new: true },
          );
          if (updatedTeacher) {
            await CreditTransaction.create({
              user: finalized.teacher,
              counterparty: finalized.learner,
              session: finalized._id,
              type: "earned",
              amount,
              balanceAfter: updatedTeacher.creditBalance,
              description: `Earned ${amount} Time Credits for teaching "${finalized.skillName}"`,
              descriptionBn: `"${finalized.skillName}" শেখানোর জন্য ${amount} টাইম ক্রেডিট অর্জিত হয়েছে`,
              uniqueKey: `${finalized._id}_${finalized.teacher}_earned`,
            });
          }
        } else if (
          finalized.paymentType === "paid" &&
          finalized.paidAmountBDT > 0
        ) {
          await PaymentRecord.create({
            payer: finalized.learner,
            payee: finalized.teacher,
            kind: "paid_learning",
            referenceId: finalized._id,
            grossAmount: finalized.paidAmountBDT,
            platformCommission: finalized.platformCommissionBDT,
            netAmount: +(
              finalized.paidAmountBDT - finalized.platformCommissionBDT
            ).toFixed(2),
            status: "recorded",
            note: `Paid learning session: ${finalized.skillName}`,
          });
        }

        await notifyUser(
          finalized.learner,
          "Session completed",
          `"${finalized.skillName}" is confirmed complete by both participants.`,
        );
        await notifyUser(
          finalized.teacher,
          "Session completed",
          `"${finalized.skillName}" is confirmed complete.${finalized.paymentType === "credits" ? ` You earned ${finalized.creditsAmount} Time Credits.` : ""}`,
        );
        return res.json({ session: finalized });
      }
    } else {
      const otherId = isLearner ? session.teacher : session.learner;
      await notifyUser(
        otherId,
        "Completion confirmation needed",
        `${req.user.name} confirmed "${session.skillName}" is complete. Please confirm as well.`,
      );
    }

    res.json({ session });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Both participants can submit a review after completion
r.post("/sessions/:id/review", protect, async (req, res) => {
  try {
    const { rating, comment = "" } = req.body;
    const session = await LearningSession.findById(req.params.id);
    if (!session || session.status !== "completed") {
      return res
        .status(400)
        .json({ message: "Only completed sessions can be reviewed." });
    }

    const isLearner = String(session.learner) === String(req.user._id);
    const isTeacher = String(session.teacher) === String(req.user._id);
    if (!isLearner && !isTeacher)
      return res.status(403).json({ message: "Access denied." });

    const reviewee = isLearner ? session.teacher : session.learner;
    const feedback = await Feedback.create({
      targetType: "session",
      targetId: session._id,
      reviewer: req.user._id,
      reviewee,
      rating: Number(rating),
      comment,
    });

    const stats = await Feedback.aggregate([
      { $match: { reviewee } },
      { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    await User.findByIdAndUpdate(reviewee, {
      averageRating: +(stats[0]?.avg || 0).toFixed(2),
      reviewCount: stats[0]?.count || 0,
    });

    res.status(201).json({ review: feedback });
  } catch (e) {
    res
      .status(400)
      .json({
        message:
          e.code === 11000 ? "You already reviewed this session." : e.message,
      });
  }
});

// Time Credit wallet & separate paid session history
r.get("/credits", protect, async (req, res) => {
  try {
    const [transactions, paidRecords] = await Promise.all([
      CreditTransaction.find({ user: req.user._id })
        .populate("counterparty", "name")
        .sort({ createdAt: -1 })
        .limit(100),
      PaymentRecord.find({
        $or: [{ payer: req.user._id }, { payee: req.user._id }],
        kind: "paid_learning",
      })
        .populate("payer", "name")
        .populate("payee", "name")
        .sort({ createdAt: -1 })
        .limit(50),
    ]);

    res.json({
      wallet: {
        creditBalance: req.user.creditBalance || 0,
        earnedCredits: req.user.earnedCredits || 0,
        spentCredits: req.user.spentCredits || 0,
        pendingCredits: req.user.pendingCredits || 0,
      },
      transactions,
      paidRecords,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default r;
