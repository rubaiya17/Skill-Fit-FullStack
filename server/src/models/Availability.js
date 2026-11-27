import mongoose from "mongoose";

const availabilitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    availableDate: { type: Date, required: true, index: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    preferredCategories: [{ type: String, trim: true }],
    skills: [{ type: String, trim: true }],
    preferredLocation: { type: String, required: true, trim: true },
    expectedPaymentBDT: { type: Number, default: 0, min: 0 },
    isNegotiable: { type: Boolean, default: true },
    intro: { type: String, default: "", maxlength: 600 },
    mode: {
      type: String,
      enum: ["online", "offline", "both"],
      default: "offline",
    },
    status: {
      type: String,
      enum: ["active", "paused", "expired"],
      default: "active",
      index: true,
    },
    isVisible: { type: Boolean, default: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

availabilitySchema.index({ status: 1, availableDate: 1, preferredLocation: 1 });

export default mongoose.model("Availability", availabilitySchema);
