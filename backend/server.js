
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

app.use(cors({
    origin: [
    "http://127.0.0.1:5500",
    "https://dofinity-project-management-tool-1.onrender.com"],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

// API Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/tasks", require("./routes/tasks"));
app.use("/api/events", require("./routes/events"));
app.use("/api/streaks", require("./routes/streaks"));
console.log("DOFINITY EVENTS ROUTE LOADED!");

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB Connected Successfully!"))
    .catch((error) => console.log("Database Connection Failed:", error.message));

// Backend Home Route
app.get("/", (req, res) => {
    res.send("DOFINITY Backend is Running!");
});


// Start Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`DOFINITY server running on port ${PORT}`);
});
