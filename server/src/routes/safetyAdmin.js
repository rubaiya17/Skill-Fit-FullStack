import { Router } from "express";
import User from "../models/User.js";
import Category from "../models/Category.js";
import QuickJob from "../models/QuickJob.js";
import LearningSession from "../models/LearningSession.js";
import CreditTransaction from "../models/CreditTransaction.js";
import PaymentRecord from "../models/PaymentRecord.js";
import Report from "../models/Report.js";
import { protect, only } from "../middleware/auth.js";
import { notifyUser } from "../utils/notify.js";

const r = Router();

// ---------------- USER SAFETY (Report, Dispute, Block) ----------------

r.post("/safety/block/:userId", protect, async (req, res) => {
  if (String(req.params.userId) === String(req.user._id)) {
    return res.status(400).json({ message: "You cannot block yourself." });
  }
  await User.findByIdAndUpdate(req.user._id, {
    $addToSet: { blockedUsers: req.params.userId },
  });
  const updated = await User.findById(req.user._id).select("blockedUsers");
  res.json({ blockedUsers: updated.blockedUsers });
});

r.delete("/safety/block/:userId", protect, async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, {
    $pull: { blockedUsers: req.params.userId },
  });
  const updated = await User.findById(req.user._id).select("blockedUsers");
  res.json({ blockedUsers: updated.blockedUsers });
});

r.get("/safety/blocked", protect, async (req, res) => {
  const me = await User.findById(req.user._id).populate(
    "blockedUsers",
    "name role avatarUrl",
  );
  res.json({ blockedUsers: me.blockedUsers || [] });
});

r.post("/safety/reports", protect, async (req, res) => {
  try {
    const {
      targetType,
      targetId,
      reportedUser,
      reason,
      details = "",
      isDispute = false,
    } = req.body;
    if (
      !["user", "quick_job", "session"].includes(targetType) ||
      !targetId ||
      !reason?.trim()
    ) {
      return res
        .status(400)
        .json({ message: "Target type, target id and reason are required." });
    }
    const report = await Report.create({
      reporter: req.user._id,
      targetType,
      targetId,
      reportedUser: reportedUser || undefined,
      reason: reason.trim(),
      details,
      isDispute: Boolean(isDispute),
    });
    res.status(201).json({ report });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

r.get("/safety/reports/mine", protect, async (req, res) => {
  const reports = await Report.find({ reporter: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ reports });
});

// ---------------- REVENUE TOOLS (Featured Listings & Org Plans) ----------------

r.post("/monetization/quick-jobs/:id/feature", protect, async (req, res) => {
  const job = await QuickJob.findOne({
    _id: req.params.id,
    poster: req.user._id,
  });
  if (!job) return res.status(404).json({ message: "Quick job not found." });

  job.isFeatured = true;
  await job.save();

  const record = await PaymentRecord.create({
    payer: req.user._id,
    kind: "featured_listing",
    referenceId: job._id,
    grossAmount: 250,
    platformCommission: 250,
    netAmount: 250,
    status: "recorded",
    note: `Featured quick job: ${job.title}`,
  });

  res.json({ job, paymentRecord: record });
});

r.post(
  "/monetization/org-subscription",
  protect,
  only("organization"),
  async (req, res) => {
    const { plan } = req.body;
    const pricing = { free: 0, pro: 1500, enterprise: 4500 };
    if (!(plan in pricing))
      return res.status(400).json({ message: "Invalid subscription plan." });

    req.user.organizationProfile.subscriptionPlan = plan;
    await req.user.save();

    let record = null;
    if (pricing[plan] > 0) {
      record = await PaymentRecord.create({
        payer: req.user._id,
        kind: "org_subscription",
        referenceId: req.user._id,
        grossAmount: pricing[plan],
        platformCommission: pricing[plan],
        netAmount: pricing[plan],
        status: "recorded",
        note: `Organization subscription plan: ${plan}`,
      });
    }
    res.json({ subscriptionPlan: plan, paymentRecord: record });
  },
);

// ---------------- ADMIN PANEL ----------------

r.get("/admin/overview", protect, only("admin"), async (req, res) => {
  const [
    users,
    organizations,
    pendingVerifications,
    quickJobs,
    sessions,
    openReports,
    creditTransactions,
  ] = await Promise.all([
    User.countDocuments({ role: { $ne: "admin" } }),
    User.countDocuments({ role: "organization" }),
    User.countDocuments({
      $or: [
        { verificationStatus: "pending" },
        { "organizationProfile.verificationStatus": "pending" },
      ],
    }),
    QuickJob.countDocuments(),
    LearningSession.countDocuments(),
    Report.countDocuments({ status: { $in: ["open", "under_review"] } }),
    CreditTransaction.countDocuments(),
  ]);

  res.json({
    stats: {
      users,
      organizations,
      pendingVerifications,
      quickJobs,
      sessions,
      openReports,
      creditTransactions,
    },
  });
});

r.get("/admin/verifications", protect, only("admin"), async (req, res) => {
  const pending = await User.find({
    $or: [
      { verificationStatus: "pending" },
      { "organizationProfile.verificationStatus": "pending" },
    ],
  }).select(
    "name email role address organizationProfile verificationStatus isVerified createdAt",
  );
  res.json({ users: pending });
});

r.patch(
  "/admin/verifications/:userId",
  protect,
  only("admin"),
  async (req, res) => {
    const { decision } = req.body;
    if (!["verified", "rejected"].includes(decision)) {
      return res
        .status(400)
        .json({ message: "Decision must be verified or rejected." });
    }
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: "User not found." });

    if (user.role === "organization") {
      user.organizationProfile.verificationStatus = decision;
    }
    user.verificationStatus = decision;
    user.isVerified = decision === "verified";
    await user.save();

    await notifyUser(
      user._id,
      "Verification update",
      `Your verification status is now ${decision}.`,
    );
    res.json({ user });
  },
);

r.get("/admin/categories", protect, only("admin"), async (req, res) => {
  const categories = await Category.find().sort({ type: 1, name: 1 });
  res.json({ categories });
});

r.post("/admin/categories", protect, only("admin"), async (req, res) => {
  try {
    const {
      name,
      nameBn,
      type,
      slug,
      icon = "briefcase",
      minAge = 18,
    } = req.body;
    if (
      !name?.trim() ||
      !nameBn?.trim() ||
      !["quick_job", "skill_exchange", "service"].includes(type)
    ) {
      return res
        .status(400)
        .json({ message: "Name, Bangla name and valid type are required." });
    }
    const finalSlug = (slug || name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-");
    const category = await Category.create({
      name: name.trim(),
      nameBn: nameBn.trim(),
      type,
      slug: finalSlug,
      icon,
      minAge: Number(minAge || 18),
    });
    res.status(201).json({ category });
  } catch (e) {
    res
      .status(400)
      .json({
        message: e.code === 11000 ? "Category slug already exists." : e.message,
      });
  }
});

r.patch("/admin/categories/:id", protect, only("admin"), async (req, res) => {
  const cat = await Category.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true },
  );
  if (!cat) return res.status(404).json({ message: "Category not found." });
  res.json({ category: cat });
});

r.delete("/admin/categories/:id", protect, only("admin"), async (req, res) => {
  const cat = await Category.findByIdAndDelete(req.params.id);
  if (!cat) return res.status(404).json({ message: "Category not found." });
  res.json({ ok: true });
});

r.get("/admin/reports", protect, only("admin"), async (req, res) => {
  const reports = await Report.find()
    .populate("reporter", "name email")
    .populate("reportedUser", "name email accountStatus")
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ reports });
});

r.patch("/admin/reports/:id", protect, only("admin"), async (req, res) => {
  const { status, adminNotes = "" } = req.body;
  if (!["open", "under_review", "resolved", "dismissed"].includes(status)) {
    return res.status(400).json({ message: "Invalid report status." });
  }
  const update = { status, adminNotes, resolvedBy: req.user._id };
  if (["resolved", "dismissed"].includes(status))
    update.resolvedAt = new Date();

  const report = await Report.findByIdAndUpdate(
    req.params.id,
    { $set: update },
    { new: true },
  );
  if (!report) return res.status(404).json({ message: "Report not found." });
  res.json({ report });
});

r.patch(
  "/admin/users/:userId/status",
  protect,
  only("admin"),
  async (req, res) => {
    const { accountStatus } = req.body;
    if (!["active", "warned", "suspended"].includes(accountStatus)) {
      return res.status(400).json({ message: "Invalid account status." });
    }
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { $set: { accountStatus } },
      { new: true },
    ).select("-passwordHash");
    if (!user) return res.status(404).json({ message: "User not found." });
    res.json({ user });
  },
);

r.patch(
  "/admin/quick-jobs/:id/moderation",
  protect,
  only("admin"),
  async (req, res) => {
    const { moderationStatus } = req.body;
    if (!["approved", "flagged", "removed"].includes(moderationStatus)) {
      return res.status(400).json({ message: "Invalid moderation status." });
    }
    const job = await QuickJob.findByIdAndUpdate(
      req.params.id,
      { $set: { moderationStatus } },
      { new: true },
    );
    if (!job) return res.status(404).json({ message: "Quick job not found." });
    res.json({ job });
  },
);

r.get(
  "/admin/credit-transactions",
  protect,
  only("admin"),
  async (req, res) => {
    const transactions = await CreditTransaction.find()
      .populate("user", "name email")
      .populate("counterparty", "name email")
      .sort({ createdAt: -1 })
      .limit(150);
    res.json({ transactions });
  },
);

r.get("/admin/quick-jobs", protect, only("admin"), async (req, res) => {
  const jobs = await QuickJob.find()
    .populate("poster", "name email role organizationProfile")
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ jobs });
});

export default r;
