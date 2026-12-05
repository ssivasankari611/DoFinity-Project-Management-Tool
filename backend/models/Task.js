
const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: ""
        },

        dueDate: {
            type: Date,
            default: null
        },

        difficulty: {
            type: String,
            enum: ["Easy", "Medium", "Hard"],
            default: "Medium"
        },

        status: {
            type: String,
            enum: ["todo", "progress", "done"],
            default: "todo"
        },

        // Latest completion date
        completedAt: {
            type: Date,
            default: null
        },

        // Preserve earlier completion dates
        completionHistory: [
            {
                completedAt: {
                    type: Date,
                    required: true
                }
            }
        ]
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Task", taskSchema);
