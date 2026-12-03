const express = require("express");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const { createDonation, initializeDonationPayment, getMyDonations, getAllDonations, getDonationStats, 
    getDonationByReference, updateDonationStatus, 
    deleteDonation
 } = require("../controllers/donationController");


const router = express.Router();

router.post(
    "/initialize",
    protect,
    authorizeRoles("Donor"),
    initializeDonationPayment

);

router.post(
    "/",
    protect,
    authorizeRoles("Donor"),
    createDonation
);

router.get(
    "/my-donations",
    protect,
    authorizeRoles("Donor"),
    getMyDonations
);

router.get(
    "/",
    protect,
    authorizeRoles("Admin"),
    getAllDonations
);

router.get(
    "/stats",
    protect,
    authorizeRoles("Admin"),
    getDonationStats
);

router.get(
    "/reference/:reference",
    protect,
    authorizeRoles("Admin"),
    getDonationByReference
);

router.patch(
    "/:id/status",
    protect,
    authorizeRoles("Admin"),
    updateDonationStatus
);

router.delete(
    "/:id",
    protect,
    authorizeRoles("Admin"),
    deleteDonation
);

module.exports = router;