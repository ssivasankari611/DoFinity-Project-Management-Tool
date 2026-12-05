
const express = require("express");
const Task = require("../models/Task");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Protect all task routes
router.use(authMiddleware);


// ========================================
// GET ALL TASKS
// ========================================

router.get("/", async (req, res) => {

    try {

        const tasks = await Task.find({
            userId: req.userId
        }).sort({ createdAt: -1 });

        res.status(200).json(tasks);

    } catch (error) {

        console.error("FETCH TASKS ERROR:", error);

        res.status(500).json({
            message: "Unable to fetch tasks."
        });
    }
});


// ========================================
// ADD NEW TASK
// ========================================

router.post("/", async (req, res) => {

    try {

        const {
            title,
            description,
            dueDate,
            difficulty
        } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({
                message: "Task title is required."
            });
        }

        const task = await Task.create({
            userId: req.userId,
            title: title.trim(),
            description: description || "",
            dueDate: dueDate || null,
            difficulty: difficulty || "Medium",
            status: "todo",
            completedAt: null,
            completionHistory: []
        });

        res.status(201).json({
            message: "Task created successfully!",
            task
        });

    } catch (error) {

        console.error("CREATE TASK ERROR:", error);

        res.status(500).json({
            message: "Unable to create task."
        });
    }
});


// ========================================
// UPDATE TASK
// ========================================

router.put("/:id", async (req, res) => {

    try {

        const allowedFields = [
            "title",
            "description",
            "dueDate",
            "difficulty",
            "status"
        ];

        const updates = {};

        for (const field of allowedFields) {

            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        const task = await Task.findOne({
            _id: req.params.id,
            userId: req.userId
        });

        if (!task) {
            return res.status(404).json({
                message: "Task not found."
            });
        }


        // Record a new completion
        if (
            updates.status === "done" &&
            task.status !== "done"
        ) {

            const completionDate = new Date();

            task.completedAt = completionDate;

            task.completionHistory.push({
                completedAt: completionDate
            });
        }


        // Reopening a task does not erase its history
        if (
            updates.status &&
            updates.status !== "done" &&
            task.status === "done"
        ) {

            task.completedAt = null;
        }


        // Apply permitted updates
        Object.assign(task, updates);

        await task.save();

        res.status(200).json({
            message: "Task updated successfully!",
            task
        });

    } catch (error) {

        console.error("UPDATE TASK ERROR:", error);

        res.status(500).json({
            message: "Unable to update task."
        });
    }
});


// ========================================
// DELETE TASK
// ========================================

router.delete("/:id", async (req, res) => {

    try {

        const task = await Task.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId
        });

        if (!task) {
            return res.status(404).json({
                message: "Task not found."
            });
        }

        res.status(200).json({
            message: "Task deleted successfully!"
        });

    } catch (error) {

        console.error("DELETE TASK ERROR:", error);

        res.status(500).json({
            message: "Unable to delete task."
        });
    }
});


module.exports = router;
