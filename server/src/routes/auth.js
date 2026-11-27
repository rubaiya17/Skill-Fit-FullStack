import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import CreditTransaction from "../models/CreditTransaction.js";
import { protect } from "../middleware/auth.js";

const r = Router();

export const computeAge = (dob) => {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
};

export const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  address: u.address,
  bio: u.bio,
  skills: u.skills,
  categories: u.categories,
  experience: u.experience,
  portfolio: u.portfolio,
  availability: u.availability,
  avatarUrl: u.avatarUrl,
  dateOfBirth: u.dateOfBirth,
  isMinor: u.isMinor,
  guardianName: u.guardianName,
  guardianPhone: u.guardianPhone,
  guardianConsent: u.guardianConsent,
  teachSkills: u.teachSkills || [],
  learnSkills: u.learnSkills || [],
  creditBalance: u.creditBalance || 0,
  earnedCredits: u.earnedCredits || 0,
  spentCredits: u.spentCredits || 0,
  pendingCredits: u.pendingCredits || 0,
  organizationProfile: u.organizationProfile || {},
  isVerified: u.isVerified,
  verificationStatus: u.verificationStatus,
  accountStatus: u.accountStatus,
  blockedUsers: u.blockedUsers || [],
  averageRating: u.averageRating || 0,
  reviewCount: u.reviewCount || 0,
});

r.post("/register", async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role = "individual",
      phone,
      address,
      skills,
      categories,
      experience,
      dateOfBirth,
      guardianName,
      guardianPhone,
      guardianConsent,
      organizationProfile,
    } = req.body;

    if (
      !name ||
      !email ||
      !password ||
      !["individual", "organization", "customer", "provider"].includes(role)
    ) {
      return res
        .status(400)
        .json({
          message:
            "Name, email, password and a valid account type are required.",
        });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters." });
    }
    if (
      role === "provider" &&
      (!Array.isArray(categories) ||
        !categories.length ||
        !Array.isArray(skills) ||
        !skills.length)
    ) {
      return res
        .status(400)
        .json({
          message: "Providers must select at least one category and one skill.",
        });
    }
    if (role === "organization" && !organizationProfile?.orgName?.trim()) {
      return res
        .status(400)
        .json({ message: "Organization name is required." });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing)
      return res
        .status(409)
        .json({ message: "An account with this email already exists." });

    const isAdminEmail =
      process.env.ADMIN_EMAIL &&
      normalizedEmail === process.env.ADMIN_EMAIL.toLowerCase().trim();
    const finalRole = isAdminEmail ? "admin" : role;
    const age = computeAge(dateOfBirth);
    const isMinor =
      finalRole === "organization" ? false : age !== null && age < 18;
    const starterCredits = ["individual", "customer", "provider"].includes(
      finalRole,
    )
      ? 60
      : 0;

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email: normalizedEmail,
      phone,
      address,
      role: finalRole,
      passwordHash,
      creditBalance: starterCredits,
      skills: Array.isArray(skills) ? skills : [],
      categories: Array.isArray(categories) ? categories : [],
      experience: experience || "",
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      isMinor,
      guardianName: guardianName || "",
      guardianPhone: guardianPhone || "",
      guardianConsent: Boolean(guardianConsent),
      organizationProfile:
        finalRole === "organization"
          ? {
              orgName: organizationProfile.orgName.trim(),
              orgType: organizationProfile.orgType || "",
              description: organizationProfile.description || "",
              contactEmail: organizationProfile.contactEmail || normalizedEmail,
              contactPhone: organizationProfile.contactPhone || phone || "",
              website: organizationProfile.website || "",
              location: organizationProfile.location || address || "",
              representativeName:
                organizationProfile.representativeName || name,
              representativeRole: organizationProfile.representativeRole || "",
            }
          : undefined,
    });

    if (starterCredits > 0) {
      await CreditTransaction.create({
        user: user._id,
        type: "welcome_bonus",
        amount: starterCredits,
        balanceAfter: starterCredits,
        description: "Welcome starter credit (1 hour of learning)",
        descriptionBn:
          "নতুন অ্যাকাউন্টের জন্য ৬০ ওয়েলকাম ক্রেডিট (১ ঘণ্টা শেখার সুযোগ)",
        uniqueKey: `${user._id}_welcome`,
      });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });
    res.status(201).json({ token, user: publicUser(user) });
  } catch (e) {
    res.status(500).json({ message: e.message || "Registration failed." });
  }
});

r.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email?.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user || !(await bcrypt.compare(password || "", user.passwordHash))) {
      return res
        .status(401)
        .json({ message: "Email or password is incorrect." });
    }
    if (user.accountStatus === "suspended") {
      return res
        .status(403)
        .json({
          message: "Your account is suspended. Please contact support.",
        });
    }
    if (
      process.env.ADMIN_EMAIL &&
      normalizedEmail === process.env.ADMIN_EMAIL.toLowerCase().trim() &&
      user.role !== "admin"
    ) {
      user.role = "admin";
      await user.save();
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    });
    res.json({ token, user: publicUser(user) });
  } catch {
    res.status(500).json({ message: "Could not sign in." });
  }
});

r.get("/me", protect, (req, res) => res.json({ user: publicUser(req.user) }));

r.patch("/me", protect, async (req, res) => {
  try {
    const allowed = [
      "name",
      "phone",
      "address",
      "bio",
      "skills",
      "categories",
      "experience",
      "portfolio",
      "availability",
      "avatarUrl",
      "guardianName",
      "guardianPhone",
      "guardianConsent",
    ];
    for (const k of allowed) {
      if (req.body[k] !== undefined) req.user[k] = req.body[k];
    }
    if (req.body.dateOfBirth !== undefined) {
      req.user.dateOfBirth = req.body.dateOfBirth
        ? new Date(req.body.dateOfBirth)
        : undefined;
      const age = computeAge(req.user.dateOfBirth);
      req.user.isMinor =
        req.user.role === "organization" ? false : age !== null && age < 18;
    }
    if (req.body.organizationProfile && req.user.role === "organization") {
      const orgAllowed = [
        "orgName",
        "orgType",
        "logoUrl",
        "description",
        "contactEmail",
        "contactPhone",
        "website",
        "location",
        "representativeName",
        "representativeRole",
      ];
      for (const ok of orgAllowed) {
        if (req.body.organizationProfile[ok] !== undefined) {
          req.user.organizationProfile[ok] = req.body.organizationProfile[ok];
        }
      }
    }
    await req.user.save();
    res.json({ user: publicUser(req.user) });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

r.post("/request-verification", protect, async (req, res) => {
  try {
    if (req.user.role === "organization") {
      req.user.organizationProfile.verificationStatus = "pending";
      req.user.organizationProfile.verificationNotes = req.body.notes || "";
    } else {
      req.user.verificationStatus = "pending";
    }
    await req.user.save();
    res.json({
      user: publicUser(req.user),
      message: "Verification request submitted.",
    });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

export default r;
