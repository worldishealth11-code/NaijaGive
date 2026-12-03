const mongoose = require("mongoose");
const Donation = require("../models/Donation");
const Campaign = require("../models/Campaign");
const { createAuditLog } = require("../services/auditService");
const { initializePaystackPayment } = require("../services/paymentService");

const { randomUUID } = require("crypto");
const createDonation = async (req, res) => {
    try {
        const { campaignId, amount } = req.body;

        if (!mongoose.Types.ObjectId.isValid(campaignId)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid campaign ID."
            });
        }

        if(!amount || !Number.isFinite(amount) || amount <= 0 
        || amount > 1000000000) {
            return res.status(400).json({
                success: false,
                message: "Donation amount must be between 1 and 1,000,000,000."
            });
        }

        const campaign = await Campaign.findById(campaignId);

        if (!campaign) {
            return res.status(404).json({
                success: false,
                message: "Campaign not found."
            });
        }
        
        if (campaign.status !== "active") {
            return res.status(400).json({
                success: false,
                message: "Donation are only allowed for active campaigns."
            });
        }

        const donation = await Donation.create({
            donor: req.user._id,
            campaign: campaign._id,
            amount,
            reference: randomUUID()
        });

        res.status(201).json({
            success: true,
            message: "Donation record created succesfully.",
            donation
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const initializeDonationPayment = async (req, res) => {
    try {
        const { campaignId, amount } = req.body;

        if (!mongoose.Types.ObjectId.isValid(campaignId)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid campaign ID."
            });
        }
        if (
            !Number.isFinite(amount) || amount <= 0 || amount > 1000000000
        ) {
            return res.status(400).json({
                sucess: false,
                message: "Please provide a valid donation amount."
            });
        }

        const campaign = await Campaign.findById(campaignId);

        if (!campaign || campaign.status !== "active") {
            return res.status(400).json({
                success: false,
                message: "Your account must have an email address."
            });
        }

        const reference = randomUUID();

        const donation = await Donation.create({
            donor: req.user._id,
            campaign: campaign._id,
            amount,
            reference
        });

        try {
            const payment = await initializePaystackPayment({
                email: req.user.email,
                amount,
                reference
            });

            return res.status(201).json({
                sucess: true,
                message: "Payment initialized successfully.",
                authorizationUrl: payment.authorization_url,
                reference: payment.reference,
                donation
            });

        } catch (paymentError) {
            await donation.deleteOne();
            throw paymentError;
        }

    } catch (error) {
        console.log("Payment initialization error:", error.message);
        
        return res.status(500).json({
            success: false,
            message: "Unable to initialize donation payment."
        });
    }
};

const getMyDonations = async (req, res) => {
    try {
        const donations = await Donation.find({
            donor: req.user._id
        })
        .populate("campaign", "title status")
        .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: donations.length,
            donations
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const getAllDonations = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page) || 1,
    1);
    const limit = Math.min(
        Math.max(parseInt(req.query.limit) || 10, 1),
        100
    );

    const skip = (page - 1) * limit;

    const filter = {};
    
    if (req.query.paymentStatus) {
        filter.paymentStatus = req.query.paymentStatus;
    }

    if (req.query.campaignId) {
        filter.campaign = req.query.campaignId;
    }

    if (req.query.donorId) {
        filter.donor = req.query.donorId;
    }

    const totalDonations = await Donation.countDocuments(filter);

    const donations = await Donation.find(filter)
    .populate("donor", "name email")
    .populate("campaign", "title status")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

    res.status(200).json({
        success: true,
        totalDonations,
        currentPage: page,
        totalPages: Math.ceil(totalDonations / limit),
        donations
    });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const getDonationStats = async (req, res) => {
    try {
        const totalDonations = await Donation.countDocuments();

        const successfulDonations = await Donation.countDocuments({
            paymentStatus: "successful"
        });

        const pendingDonations = await Donation.countDocuments({
            paymentStatus: "pending"
        });

        const totalAmount = await Donation.aggregate([
            {
                $match: {
                    paymentStatus: "successful"
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: "$amount" }
                }
            }
        ]);

        res.status(200).json({
            success: true,
            statistics: {
                totalDonations,
                successfulDonations,
                pendingDonations,
                totalAmount: totalAmount[0]?.total || 0
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const getDonationByReference = async (req, res) => {
    try {
        const { reference } = req.params;
        const donation = await Donation.findOne({ reference })
        .populate("donor", "name email")
        .populate("campaign", "title status");

        if(!donation) {
            return res.status(404).json({
                success: false,
                message: "Donation not found."
            });
        }

        res.status(200).json({
            success: true,
            donation
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const updateDonationStatus = async (req, res) => {
    try {
        const { paymentStatus } = req.body;

        if (paymentStatus !== "failed") {
            return res.status(400).json({
                success: false,
                message: "Only verified payment processing can mark a donation as successful. Admins can only mark pending donations as failed."
            });
        }

        const donation = await Donation.findById(req.params.id);

        if (!donation) {
            return res.status(404).json({
                success: false,
                message: "Donation not found."
            });
        }

        if (donation.paymentStatus !== "pending") {
            return res.status(400).json({
                success: false,
                message: "Only pending donations can be marked as failed."
            });
        }

        donation.paymentStatus = "failed";
        await donation.save();

        await createAuditLog({
            actor: req.user._id,
            action: "DONATION_MARKED_FAILED",
            resourceType: "Donations",
            resourceId: donation._id,
            details: "Admin marked donation as failed"
        });

        return res.status(200).json({
            success: true,
            message: "Donation marked as failed.",
            donation
        });

    } catch (error) {
        console.error("Update donation status error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update donation status."
        });
    }
};

const deleteDonation = async (req, res) => {
    try {
        const donation = await Donation.findById(req.params.id);

        if (!donation) {
            return res.status(404).json({
                success: false,
                message: "Donation not found."
            });
        }

        if (donation.paymentStatus === "successful") {
            return res.status(400).json({
                success: false,
                message: "Successful donations cannot be deleted."
            });
        }

        await donation.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Donation deleted successfully."
        });

    } catch (error) {
        console.error("Delete donation error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to delete donation."
        });
    }
};

module.exports = { createDonation, initializeDonationPayment,
     getMyDonations, getAllDonations, getDonationStats, getDonationByReference, 
    updateDonationStatus, deleteDonation };