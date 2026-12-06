
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

app.use(cors({
    origin: [
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "https://dofinity-project-management-tool-1.onrender.com"
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

// Connect to MongoDB and reuse the connection
let connectionPromise;

async function connectDB() {
    if (mongoose.connection.readyState === 1) {
        return;
    }

    if (!connectionPromise) {
        connectionPromise = mongoose.connect(process.env.MONGO_URI)
            .catch(error => {
                connectionPromise = null;
                throw error;
            });
    }

    await connectionPromise;
}

// Ensure database connection before API requests
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        res.status(503).json({
            message: "Database connection unavailable."
        });
    }
});

// API Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/tasks", require("./routes/tasks"));
app.use("/api/events", require("./routes/events"));
app.use("/api/streaks", require("./routes/streaks"));

// Backend Home Route
app.get("/", (req, res) => {
    res.json({
        message: "DOFINITY Backend is Running!",
        status: "OK"
    });
});

// Export Express app for Vercel
module.exports = app;

// Run normally when developing locally
if (require.main === module) {
    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
        console.log(`DOFINITY server running on port ${PORT}`);
    });
}
