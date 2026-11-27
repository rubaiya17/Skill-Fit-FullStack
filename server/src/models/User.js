import mongoose from "mongoose";

const teachSkillSchema = new mongoose.Schema(
  {
    skillName: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, required: true, trim: true },
    experienceLevel: {
      type: String,
      enum: ["beginner", "intermediate", "expert"],
      default: "intermediate",
    },
    description: { type: String, default: "", maxlength: 800 },
    teachingMethod: { type: String, default: "", maxlength: 300 },
    availableTimes: [{ type: String, trim: true }],
    mode: {
      type: String,
      enum: ["online", "offline", "both"],
      default: "both",
    },
    location: { type: String, default: "", trim: true },
    portfolioUrl: { type: String, default: "", trim: true },
    pricingType: {
      type: String,
      enum: ["free", "credits", "paid", "credits_and_paid"],
      default: "credits",
    },
    paidRateBDT: { type: Number, default: 0, min: 0 },
  },
  { _id: true },
);

const learnSkillSchema = new mongoose.Schema(
  {
    skillName: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, required: true, trim: true },
    currentLevel: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
    },
    preferredMode: {
      type: String,
      enum: ["online", "offline", "both"],
      default: "both",
    },
    preferredTimes: [{ type: String, trim: true }],
    location: { type: String, default: "", trim: true },
    notes: { type: String, default: "", maxlength: 500 },
  },
  { _id: true },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, trim: true, default: "" },
    passwordHash: { type: String, required: true },
    // Keep legacy customer/provider roles valid so existing records don't break
    role: {
      type: String,
      enum: ["individual", "organization", "admin", "customer", "provider"],
      default: "individual",
    },
    address: { type: String, trim: true, default: "" },
    bio: { type: String, maxlength: 1000, default: "" },
    skills: [{ type: String, trim: true }],
    categories: [{ type: String, trim: true }],
    experience: { type: String, default: "" },
    portfolio: [{ title: String, url: String, description: String }],
    availability: {
      type: String,
      enum: ["available", "busy", "unavailable"],
      default: "available",
    },
    avatarUrl: { type: String, default: "" },

    dateOfBirth: { type: Date },
    isMinor: { type: Boolean, default: false },
    guardianName: { type: String, default: "", trim: true },
    guardianPhone: { type: String, default: "", trim: true },
    guardianConsent: { type: Boolean, default: false },

    teachSkills: [teachSkillSchema],
    learnSkills: [learnSkillSchema],

    // Platform learning credits (never convertible to real cash)
    creditBalance: { type: Number, default: 0, min: 0 },
    earnedCredits: { type: Number, default: 0, min: 0 },
    spentCredits: { type: Number, default: 0, min: 0 },
    pendingCredits: { type: Number, default: 0, min: 0 },

    organizationProfile: {
      orgName: { type: String, default: "", trim: true },
      orgType: { type: String, default: "", trim: true },
      logoUrl: { type: String, default: "" },
      description: { type: String, default: "", maxlength: 1500 },
      contactEmail: { type: String, default: "", trim: true },
      contactPhone: { type: String, default: "", trim: true },
      website: { type: String, default: "", trim: true },
      location: { type: String, default: "", trim: true },
      representativeName: { type: String, default: "", trim: true },
      representativeRole: { type: String, default: "", trim: true },
      verificationStatus: {
        type: String,
        enum: ["unverified", "pending", "verified", "rejected"],
        default: "unverified",
      },
      verificationNotes: { type: String, default: "" },
      subscriptionPlan: {
        type: String,
        enum: ["free", "pro", "enterprise"],
        default: "free",
      },
    },

    isVerified: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ["unverified", "pending", "verified", "rejected"],
      default: "unverified",
    },
    accountStatus: {
      type: String,
      enum: ["active", "warned", "suspended"],
      default: "active",
    },
    blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    averageRating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// Keep array indexes separate since MongoDB disallows parallel arrays in one compound index
userSchema.index({ role: 1, categories: 1 });
userSchema.index({ role: 1, skills: 1 });
userSchema.index({ "teachSkills.skillName": 1 });
userSchema.index({ "teachSkills.category": 1 });

export default mongoose.model("User", userSchema);
