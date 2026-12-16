const mongoose = require("mongoose");

const barberSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true,
            select: false
        },

        mobile: {
            type: String,
            trim: true,
            default: ""
        },

        experience: {
            type: Number,
            default: 0,
            min: 0
        },

        specialization: {
            type: String,
            trim: true,
            default: "General Styling"
        },

        role: {
            type: String,
            default: "barber",
            immutable: true
        },

        isAvailable: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

const Barber = mongoose.model("Barber", barberSchema);

module.exports = Barber;
