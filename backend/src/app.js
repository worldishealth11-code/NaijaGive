const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { globalRequestLimiter } = require("./middleware/rateLimitMiddleware");
const healthRoutes = require("./routes/healthRoutes");
const campaignRoutes = require("./routes/campaignRoutes");
const authRoutes = require("./routes/authRoutes");
const protectedRoutes = require("./routes/protectedRoutes");
const adminRoutes = require("./routes/adminRoutes");
const donationRoutes = require("./routes/donationRoutes");

const app = express();

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(globalRequestLimiter);
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false, limit: "20kb" }));

app.use("/api/v1", healthRoutes);
app.use("/api/v1/campaigns", campaignRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api", protectedRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/v1/donations", donationRoutes);

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
});

app.use((error, req, res, next) => {
    console.error(error.message);

    if (error.type === "entity.too.large") {
        return res.status(413).json({
            success: false,
            message: "Request body is too large"
        });
    }

    return res.status(error.status || 500).json({
        success: false,
        message: error.status ? error.message : "Something went wrong"
    });
});

module.exports = app;
