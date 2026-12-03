const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const dotenv = require("dotenv");

const NGO_EMAILS = [
    "ngo@gmail.com"
];

const candidateEnvPaths = [
    path.resolve(__dirname, "../../../.env"),
    path.resolve(process.cwd(), ".env")
].filter((value, index, array) => array.indexOf(value) === index);

const envPath = candidateEnvPaths.find((filePath) => fs.existsSync(filePath)) || candidateEnvPaths[0];
dotenv.config({ path: envPath });

const User = require("../models/User");

const makeNgo = async () => {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error("MongoDB URI was not loaded. Check your .env location.");
        }

        await mongoose.connect(process.env.MONGODB_URI);

        for (const email of NGO_EMAILS) {
            const normalizedEmail = email.trim().toLowerCase();
            const user = await User.findOneAndUpdate(
                { email: normalizedEmail },
                { role: "Ngo" },
                { new: true, runValidators: true }
            );

            if (!user) {
                console.log(`NGO account not found: ${normalizedEmail}`);
                continue;
            }

            console.log("NGO account updated successfully!");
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
    makeNgo();
}

module.exports = { NGO_EMAILS, makeNgo };