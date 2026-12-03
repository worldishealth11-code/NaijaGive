const mongoose = require("mongoose");
const { SUPPORTED_CURRENCIES } = require("../utils/currency");

const campaignSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 100
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 2000
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // Campaign target, stored in minor units.
    targetAmountMinor: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Target amount must be a safe whole number"
      }
    },

    // Currency selected by the NGO.
    targetCurrency: {
      type: String,
      required: true,
      uppercase: true,
      enum: Object.keys(SUPPORTED_CURRENCIES),
      default: "NGN"
    },

    // Updated only after a donation payment is verified.
    amountRaisedMinor: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Amount raised must be a safe whole number"
      }
    },

    status: {
      type: String,
      enum: ["pending", "active", "completed", "rejected"],
      default: "pending"
    },

    rejectionReason: {
      type: String,
      trim: true,
      default: null
    }
  },
  {
    timestamps: true
  }
);

campaignSchema.index({ status: 1, createdAt: -1 });
campaignSchema.index({ createdBy: 1, createdAt: -1 });

const Campaign = mongoose.model("Campaign", campaignSchema);

module.exports = Campaign;