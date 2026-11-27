import mongoose from "mongoose";

// Bidirectional review model for both learning sessions and quick jobs
const feedbackSchema = new mongoose.Schema(
  {
    targetType: {
      type: String,
      enum: ["session", "quick_job"],
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reviewee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, default: "", maxlength: 1000 },
  },
  { timestamps: true },
);

feedbackSchema.index(
  { targetType: 1, targetId: 1, reviewer: 1, reviewee: 1 },
  { unique: true },
);

export default mongoose.model("Feedback", feedbackSchema);
