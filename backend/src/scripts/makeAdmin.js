const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const dotenv = require("dotenv");

const ADMIN_EMAILS = [
    "Admin@gmail.com"
];

const candidateEnvPaths = [
    path.resolve(__dirname, "../../../.env"),
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "../.env"),
    path.resolve(process.cwd(), "../../.env")
].filter((value, index, array) => array.indexOf(value) === index);

const envPath = candidateEnvPaths.find((filePath) => fs.existsSync(filePath)) || candidateEnvPaths[0];
dotenv.config({ path: envPath });

const User = require("../models/User");

const makeAdmin = async () => {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error("MongoDB URI was not loaded. Check your .env location.");
        }

        await mongoose.connect(process.env.MONGODB_URI);

        for (const email of ADMIN_EMAILS) {
            const normalizedEmail = email.trim().toLowerCase();
            const user = await User.findOneAndUpdate(
                { email: normalizedEmail },
                { role: "Admin" },
                { new: true, runValidators: true }
            );

            if (!user) {
                console.log(`Admin account not found: ${normalizedEmail}`);
                continue;
            }

            console.log("Admin account updated successfully!");
            console.log("Name:", user.name);
            console.log("Email:", user.email);
            console.log("Role:", user.role);
        }

    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    }
};

if (require.main === module) {
    makeAdmin();
}

module.exports = { ADMIN_EMAILS, makeAdmin };