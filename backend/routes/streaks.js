
const express = require("express");
const Task = require("../models/Task");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authMiddleware);

// GET STREAK DETAILS
router.get("/", async (req, res) => {
    try {
        const tasks = await Task.find({
            userId: req.userId,
            dueDate: { $ne: null }
        });

        const today = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).format(new Date());

        // Group tasks by scheduled date
        const dailyTasks = {};

        tasks.forEach(task => {
            const dateKey = new Date(task.dueDate)
                .toISOString()
                .slice(0, 10);

            if (dateKey > today) return;

            if (!dailyTasks[dateKey]) {
                dailyTasks[dateKey] = [];
            }

            dailyTasks[dateKey].push(task);
        });

        const activeDates = Object.keys(dailyTasks).sort();

        const successfulDays = activeDates.filter(date =>
            dailyTasks[date].every(task => task.status === "done")
        );

        // Calculate best streak
        let bestStreak = 0;
        let runningStreak = 0;

        activeDates.forEach(date => {
            if (successfulDays.includes(date)) {
                runningStreak++;
                bestStreak = Math.max(bestStreak, runningStreak);
            } else {
                runningStreak = 0;
            }
        });

        // Calculate current streak
        let currentStreak = 0;

        for (let i = activeDates.length - 1; i >= 0; i--) {
            if (successfulDays.includes(activeDates[i])) {
                currentStreak++;
            } else {
                break;
            }
        }

        const totalActiveDays = activeDates.length;

        const consistency = totalActiveDays === 0
            ? 0
            : Math.round(
                (successfulDays.length / totalActiveDays) * 100
            );

        res.status(200).json({
            currentStreak,
            bestStreak,
            consistency,
            totalActiveDays,
            successfulDays,
            activeDates
        });

    } catch (error) {
        console.error("STREAK ERROR:", error);

        res.status(500).json({
            message: "Unable to calculate streaks."
        });
    }
});

module.exports = router;
