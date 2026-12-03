const { rateLimit } = require("express-rate-limit");

const parsePositiveInteger = (value, fallback) => {
    const parsed = Number.parseInt(value, 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const globalRequestLimiter = rateLimit({
    windowMs: parsePositiveInteger(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    limit: parsePositiveInteger(process.env.RATE_LIMIT_MAX, 100),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
});

const authRequestLimiter = rateLimit({
    windowMs: parsePositiveInteger(process.env.AUTH_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    limit: parsePositiveInteger(process.env.AUTH_RATE_LIMIT_MAX, 10),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many login or registration attempts. Please try again later."
    }
});

module.exports = {
    globalRequestLimiter,
    authRequestLimiter
};
