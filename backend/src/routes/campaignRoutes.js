const express = require("express");
const Campaign = require("../models/Campaign");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { createAuditLog } = require("../services/auditService");
const { getMyCampaigns } = require("../controllers/campaignController");
const { isSupportedCurrency, toMinorUnits } = require("../utils/currency");

const router = express.Router();

// 1. CREATE CAMPAIGN (NGO)
router.post("/", protect, authorizeRoles("Ngo"), async (req, res) => {
    try {
        const { title, description, targetAmount, targetCurrency = "NGN" } = req.body;

        const currency = targetCurrency.toString().trim().toUpperCase();

        if (typeof title !== "string" || !title.trim() || title.trim().length < 5 || 
    title.trim().length > 100) {
            return res.status(400).json({
                success: false,
                message: "Title must be between 5 and 100 characters"
            });
        }

        if (typeof description !== "string" || !description.trim() || 
        description.trim().length < 20 || description.trim().length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Description must be between 20 and 2000 characters"
            });
        }

        if (
            typeof targetAmount !== "number" ||
            !Number.isFinite(targetAmount) ||
            targetAmount <= 0 || targetAmount > 1000000000
        ) {
            return res.status(400).json({
                success: false,
                message: "Target amount must be between 1 and 1,000,000,000"
            });
        }

        if (!isSupportedCurrency(currency)) {
            return res.status(400).json({
                success: false,
                message: "Unsupported currency"
            });
        }

        const campaign = await Campaign.create({
            title: title.trim(),
            description: description.trim(),
            targetAmountMinor: toMinorUnits(targetAmount, currency),
            targetCurrency: currency,
            createdBy: req.user._id
        });

        return res.status(201).json({
            success: true,
            message: "Campaign created successfully",
            campaign
        });

    } catch (error) {
        console.error("Create campaign error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to create campaign"
        });
    }
});

// 2. GET ALL CAMPAIGNS
router.get("/", async (req, res) => {
    try {
        const campaigns = await Campaign.find({ status: "active" })
            .populate("createdBy", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: campaigns.length,
            campaigns
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });

    }
});

router.get(
    "/my-campaigns",
    protect,
    authorizeRoles("Ngo"),
    getMyCampaigns
);

// 3. ADMIN APPROVES OR REJECTS CAMPAIGN
router.patch("/:id/status", protect, authorizeRoles("Admin"), async (req, res) => {
    try {
        const { status, rejectionReason } = req.body;

        if (!["active", "rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be active or rejected"
            });
        }

        if (
            status === "rejected" &&
            (
                typeof rejectionReason !== "string" ||
                !rejectionReason.trim()
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Rejection reason is required"
            });
        }

        const campaign = await Campaign.findById(req.params.id);

        if (!campaign) {
            return res.status(404).json({
                success: false,
                message: "Campaign not found"
            });
        }

        if (campaign.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "Only pending campaigns can be reviewed"
            });
        }

        campaign.status = status;
        campaign.rejectionReason =
            status === "rejected" ? rejectionReason.trim() : null;

        await campaign.save();

        await createAuditLog({
            actor: req.user._id,
            action: status === "active"
            ? "CAMPAIGN_APRROVED"
            : "CAMPAIGN_REJECTED",
            resourceType: "Campaign",
            resourceId: campaign._id,
            details: status === "rejected"
            ? rejectionReason.trim()
            : "Campaign approved by Admin"
        });

        return res.status(200).json({
            success: true,
            message: `Campaign ${status} successfully`,
            campaign
        });

    } catch (error) {
        console.error("Review campaign error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to review campaign"
        });
    }
});

// 4. GET SINGLE CAMPAIGN
router.get("/:id", async (req, res) => {
    try {
        const campaign = await Campaign.findOne({
            _id: req.params.id,
            status: "active"
        }).populate("createdBy", "name email");

        if (!campaign) {
            return res.status(404).json({
                success: false,
                message: "Campaign not found"
            });
        }

        return res.status(200).json({
            success: true,
            campaign
        });

    } catch (error) {
        console.error("Get campaign error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to fetch campaign"
        });
    }
});

// 5. UPDATE OWN CAMPAIGN (NGO)
router.patch("/:id", protect, authorizeRoles("Ngo"), async (req, res) => {
    try {
        const { title, description, targetAmount, currency } = req.body;

        const campaign = await Campaign.findById(req.params.id);

        if (!campaign) {
            return res.status(404).json({
                success: false,
                message: "Campaign not found"
            });
        }

        if (campaign.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "You can only update your own campaigns"
            });
        }

        if (campaign.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "Only pending campaigns can be edited"
            });
        }

        if (title !== undefined) {
            if (typeof title !== "string" || !title.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid campaign title"
                });
            }
            campaign.title = title.trim();
        }

        if (description !== undefined) {
            if (typeof description !== "string" || !description.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid campaign description"
                });
            }
            campaign.description = description.trim();
        }

        if (targetAmount !== undefined) {
            if (
                typeof targetAmount !== "number" ||
                !Number.isFinite(targetAmount) ||
                targetAmount <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Target amount must be positive"
                });
            }
            campaign.targetAmount = toMinorUnits(targetAmount);
        }

        if (currency !== undefined) {
            if (!isSupportedCurrency(currency)) {
                return res.status(400).json({
                    success: false,
                    message: "Unsupported currency"
                });
            }
            campaign.currency = currency;
        }

        await campaign.save();

        return res.status(200).json({
            success: true,
            message: "Campaign updated successfully",
            campaign
        });

    } catch (error) {
        console.error("Update campaign error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to update campaign"
        });
    }
});

// 6. DELETE OWN CAMPAIGN (NGO)
router.delete("/:id", protect, authorizeRoles("Ngo"), async (req, res) => {
    try {
        const campaign = await Campaign.findById(req.params.id);

        if (!campaign) {
            return res.status(404).json({
                success: false,
                message: "Campaign not found"
            });
        }

        if (campaign.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "You can only delete your own campaigns"
            });
        }

        await campaign.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Campaign deleted successfully"
        });

    } catch (error) {
        console.error("Delete campaign error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to delete campaign"
        });
    }
});

module.exports = router;