import mongoose from "mongoose";

const creditTransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    counterparty: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    session: { type: mongoose.Schema.Types.ObjectId, ref: "LearningSession" },
    type: {
      type: String,
      enum: [
        "earned",
        "spent",
        "pending_hold",
        "pending_release",
        "refund",
        "welcome_bonus",
      ],
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    balanceAfter: { type: Number, required: true, min: 0 },
    description: { type: String, required: true },
    descriptionBn: { type: String, default: "" },
    uniqueKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true },
);

export default mongoose.model("CreditTransaction", creditTransactionSchema);
