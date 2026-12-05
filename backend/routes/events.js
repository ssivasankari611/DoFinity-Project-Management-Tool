
const express = require("express");
const router = express.Router();

const Event = require("../models/Event");
const authMiddleware = require("../middleware/authMiddleware");

// GET all important events for the logged-in user
router.get("/", authMiddleware, async (req, res) => {
    try {
        const events = await Event.find({
            userId: req.userId
        }).sort({ eventDate: 1 });

        res.json(events);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch events"
        });
    }
});

// ADD a new important event
router.post("/", authMiddleware, async (req, res) => {
    try {
        const { title, description, eventDate } = req.body;

        if (!title || !eventDate) {
            return res.status(400).json({
                message: "Event title and date are required"
            });
        }

        const event = await Event.create({
            userId: req.userId,
            title,
            description: description || "",
            eventDate
        });

        res.status(201).json({
            message: "Event created successfully",
            event
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to create event"
        });
    }
});

// DELETE an important event
router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        const event = await Event.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId
        });

        if (!event) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        res.json({
            message: "Event deleted successfully"
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to delete event"
        });
    }
});

module.exports = router;
