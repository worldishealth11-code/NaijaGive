const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
    {
        actor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        action: {
            type: String,
            required: true
        },

        resourceType: {
            type: String,
            enum: ["Campaign", "Donations"],
            required: true
        },

        resourceId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },

        details: {
            type: String,
            trim: true
        }
    },
    {
        timestamps: true
    }
);

const AuditLog = mongoose.model("AuditLog", auditLogSchema);

module.exports = AuditLog;