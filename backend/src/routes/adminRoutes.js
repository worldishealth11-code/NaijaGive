const express = require("express");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const User = require("../models/User");
const Campaign = require("../models/Campaign");

const router = express.Router();

router.get(
    "/dashboard",
    protect,
    authorizeRoles("Admin"),
    (req, res) => {
        res.status(200).json({
            message: "Welcome to the NaijaGive Admin Dashboard!",
            user: req.user.name,
            role: req.user.role
        });
    }
);

router.get(
    "/users",
    protect,
    authorizeRoles("Admin"),
    async (req, res) => {
        try {
            const users = await User.find().select("-password");

            res.status(200).json({
                success: true,
                count: users.length,
                users
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Failed to retrieve users.",
                error: error.message
            });
        }
    }
);

router.patch(
    "/users/:id/role",
    protect,
    authorizeRoles("Admin"),
    async (req, res) => {
        try {
            const { role } = req.body;

            if(!["Donor", "Ngo"].includes(role)) {
                return res.status(400).json({
                    success: false,
                    message: "Role must be Donor or Ngo."
                });
            }

            const user = await User.findByIdAndUpdate(
                req.params.id,
                { role },
                {
                    new: true,
                    runValidators: true
                }
            ).select("-password");

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: "User not found."
                });
            }

            res.status(200).json({
                success: true,
                message: "User role updated successfully.",
                user
            });


        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Failed to update user role.",
                error: error.message
            });
        }
    }
);

router.delete(
    "/users/:id",
    protect,
    authorizeRoles("Admin"),
    async (req, res) => {
        try {

            if (req.params.id === req.user._id.toString()) {
                return res.status(400).json({
                    success: false,
                    message: "You cannot delete your own account."
                });
            }

            const user = await User.findByIdAndDelete(req.params.id);

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: "User not found."
                });
            }

            res.status(200).json({
                success: true,
                message: "User deleted successfuly."
            });

        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Failed to delete user.",
                error: error.message
            });
        }
    }
);

router.patch(
    "/campaigns/:id/approve",
    protect,
    authorizeRoles("Admin"),
    async (req, res) => {
        try {
            const campaign = await Campaign.findById(req.params.id);

            if(!campaign) {
                return res.status(400).json({
                    success: false,
                    message: "Campaign not found."
                });
            }
            if (campaign.status !== "pending") {
                return res.status(400).json({
                    success: false,
                    message: "Only pending campaigns can be approved"
                });
            }

            campaign.status = "active";
            await campaign.save();

            res.status(200).json({
                message: true,
                message: "Campaign approved successfully!",
                campaign
            });

        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Failed to approve campaign.",
                error: error.message
            });
        }
    }
);

router.patch(
    "/campaigns/:id/reject",
    protect,
    authorizeRoles("Admin"),
    async (req, res) => {
        try {
        const { rejectionReason } = req.body;

        if (
            typeof rejectionReason !== "string" || !rejectionReason.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a rejection reason."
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
                message: "Only pending campaigns can be rejected."
            });
        }

        campaign.status = "rejected";
        campaign.rejectionReason = rejectionReason.trim();

        await campaign.save();

        res.status(200).json({
            success: true,
            message: "Campaign rejected successfully.",
            campaign
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

router.get(
    "/campaigns",
    protect,
    authorizeRoles("Admin"),
    async (req, res) => {
        try {
            const campaigns = await Campaign.find() .populate("createdBy", "name email");

            res.status(200).json({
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
    }
);

module.exports = router;