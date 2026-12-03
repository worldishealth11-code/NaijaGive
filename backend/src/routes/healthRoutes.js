const express = require("express");

const router = express.Router();

router.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "NaijaGive API is running",
        version: "1.0.0"
    });
});

router.post("/demo", (req, res) => {
    const { message } = req.body;

    res.status(200).json({
        success: true,
        receivedMessage: message ?? null
    });
});

router.get("/about", (req, res) => {
    res.status(200).json({
        success: true,
        name: "NaijaGive",
        purpose: "Connecting donors with verified charitable campaigns"
    });
});

module.exports = router;