import mongoose from "mongoose";

// Keeps real-money transactions separate from the legacy Job unique index and Time Credits
const paymentRecordSchema = new mongoose.Schema(
  {
    payer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    payee: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    kind: {
      type: String,
      enum: [
        "paid_learning",
        "featured_listing",
        "org_subscription",
        "quick_job",
      ],
      required: true,
    },
    referenceId: { type: mongoose.Schema.Types.ObjectId },
    grossAmount: { type: Number, required: true, min: 0 },
    platformCommission: { type: Number, default: 0, min: 0 },
    netAmount: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "BDT" },
    status: {
      type: String,
      enum: ["pending", "recorded", "refunded"],
      default: "pending",
    },
    note: { type: String, default: "" },
  },
  { timestamps: true },
);

export default mongoose.model("PaymentRecord", paymentRecordSchema);
