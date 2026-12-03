const Campaign = require("../models/Campaign");

const {
  isSupportedCurrency,
  toMinorUnits
} = require("../utils/currency");

// CREATE CAMPAIGN
const createCampaign = async (req, res) => {
  try {
    const { title, description, targetAmount, targetCurrency } = req.body;

    // Check required fields
    if (
      !title ||
      !description ||
      targetAmount === undefined ||
      targetAmount === null
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, description and target amount are required."
      });
    }

    // Check input types
    if (
      typeof title !== "string" ||
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Title and description must be text."
      });
    }

    // Clean up the input
    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    const currency = (targetCurrency || "NGN")
      .toString()
      .trim()
      .toUpperCase();

    if (!cleanTitle || !cleanDescription) {
      return res.status(400).json({
        success: false,
        message: "Title and description cannot be empty."
      });
    }

    // Validate currency
    if (!isSupportedCurrency(currency)) {
      return res.status(400).json({
        success: false,
        message: "This currency is not supported."
      });
    }

    // Convert the target into minor units
    let amountInMinorUnits;

    try {
      amountInMinorUnits = toMinorUnits(
        targetAmount,
        currency
      );
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    // Create campaign
    const campaign = await Campaign.create({
      title: cleanTitle,
      description: cleanDescription,
      targetAmountMinor: amountInMinorUnits,
      targetCurrency: currency,
      createdBy: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: "Campaign created successfully.",
      campaign
    });

  } catch (error) {
    console.error("Create campaign error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create campaign."
    });
  }
};


// GET CAMPAIGNS CREATED BY LOGGED-IN NGO
const getMyCampaigns = async (req, res) => {
  try {
    const campaigns = await Campaign.find({
      createdBy: req.user._id
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: campaigns.length,
      campaigns
    });

  } catch (error) {
    console.error("Get my campaigns error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your campaigns."
    });
  }
};


module.exports = {
  createCampaign,
  getMyCampaigns
};