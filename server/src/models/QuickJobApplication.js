import mongoose from "mongoose";

const quickJobAppSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "QuickJob",
      required: true,
      index: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    message: { type: String, default: "", maxlength: 1000 },
    expectedPaymentBDT: { type: Number, min: 0 },
    status: {
      type: String,
      enum: [
        "pending",
        "viewed",
        "shortlisted",
        "accepted",
        "rejected",
        "withdrawn",
        "completed",
      ],
      default: "pending",
      index: true,
    },
    workerConfirmedJob: { type: Boolean, default: false },
    posterMarkedCompleted: { type: Boolean, default: false },
    workerConfirmedCompleted: { type: Boolean, default: false },
    paymentStatus: {
      type: String,
      enum: ["pending", "marked_paid", "not_applicable"],
      default: "pending",
    },
  },
  { timestamps: true },
);

quickJobAppSchema.index({ job: 1, applicant: 1 }, { unique: true });

export default mongoose.model("QuickJobApplication", quickJobAppSchema);
