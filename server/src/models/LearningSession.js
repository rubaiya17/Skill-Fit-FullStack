import mongoose from "mongoose";

const learningSessionSchema = new mongoose.Schema(
  {
    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    skillId: { type: mongoose.Schema.Types.ObjectId },
    skillName: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    mode: { type: String, enum: ["online", "offline"], default: "online" },
    location: { type: String, default: "", trim: true },
    safePublicLocationConfirmed: { type: Boolean, default: false },
    scheduledDate: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, default: "" },
    // 1 minute = 1 Time Credit (30 min = 30, 60 min = 60)
    durationMinutes: { type: Number, required: true, min: 30, max: 240 },

    paymentType: {
      type: String,
      enum: ["free", "credits", "paid"],
      required: true,
    },
    creditsAmount: { type: Number, default: 0, min: 0 },
    paidAmountBDT: { type: Number, default: 0, min: 0 },
    platformCommissionBDT: { type: Number, default: 0, min: 0 },
    paymentStatus: {
      type: String,
      enum: ["not_applicable", "pending", "recorded"],
      default: "not_applicable",
    },

    status: {
      type: String,
      enum: [
        "requested",
        "accepted",
        "rejected",
        "cancelled",
        "in_progress",
        "completed",
        "disputed",
      ],
      default: "requested",
      index: true,
    },
    learnerConfirmed: { type: Boolean, default: false },
    teacherConfirmed: { type: Boolean, default: false },
    creditsSettled: { type: Boolean, default: false },
    message: { type: String, default: "", maxlength: 1000 },
    rejectionReason: { type: String, default: "", maxlength: 500 },
    completedAt: { type: Date },
  },
  { timestamps: true },
);

learningSessionSchema.index({ learner: 1, status: 1, createdAt: -1 });
learningSessionSchema.index({ teacher: 1, status: 1, createdAt: -1 });

export default mongoose.model("LearningSession", learningSessionSchema);
