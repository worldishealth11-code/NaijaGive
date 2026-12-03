const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema(
    {
        donor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        
        campaign: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Campaign",
            required: true
        },

        amount: {
            type: Number,
            required: true,
            min: 1
        },

        paymentStatus: {
            type: String,
            enum: ["pending", "successful", "failed"],
            default: "pending"
        },

        reference: {
            type: String,
            unique: true,
            required: true
        }
    },
    { timestamps : true }
);

const Donation = mongoose.model("Donation", donationSchema);

module.exports = Donation;