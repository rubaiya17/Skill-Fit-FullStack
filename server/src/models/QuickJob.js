import mongoose from "mongoose";

const quickJobSchema = new mongoose.Schema(
  {
    poster: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    posterType: {
      type: String,
      enum: ["individual", "organization"],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    category: { type: String, required: true, trim: true, index: true },
    description: { type: String, required: true, maxlength: 3000 },
    workersNeeded: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      default: 1,
    },
    workDate: { type: Date, required: true, index: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    location: { type: String, required: true, trim: true },
    mode: {
      type: String,
      enum: ["online", "offline", "both"],
      default: "offline",
    },
    safePublicLocation: { type: Boolean, default: true },
    paymentAmountBDT: { type: Number, default: 0, min: 0 },
    isNegotiable: { type: Boolean, default: false },
    requiredSkills: [{ type: String, trim: true }],
    experienceRequired: { type: String, default: "", maxlength: 500 },
    applicationDeadline: { type: Date, required: true },
    contactInstructions: { type: String, default: "", maxlength: 500 },
    minAge: { type: Number, default: 18, min: 14, max: 65 },
    isMinorSafe: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    status: {
      type: String,
      enum: [
        "draft",
        "published",
        "filled",
        "in_progress",
        "completed",
        "cancelled",
        "expired",
      ],
      default: "published",
      index: true,
    },
    moderationStatus: {
      type: String,
      enum: ["approved", "flagged", "removed"],
      default: "approved",
    },
    selectedWorkers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    completedAt: { type: Date },
  },
  { timestamps: true },
);

quickJobSchema.index({ status: 1, workDate: 1, category: 1 });

export default mongoose.model("QuickJob", quickJobSchema);
