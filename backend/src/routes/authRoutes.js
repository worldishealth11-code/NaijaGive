const express = require("express");

const router = express.Router();

const { registerUser, loginUser } = require("../controllers/authController");
const { authRequestLimiter } = require("../middleware/rateLimitMiddleware");

router.use(authRequestLimiter);

router.post("/register", registerUser);

router.post("/login", loginUser);

module.exports = router;