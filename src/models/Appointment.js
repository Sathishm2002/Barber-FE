
const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
    {
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        barber: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Barber",
            required: true
        },

        service: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Service",
            required: true
        },

        date: {
            type: Date,
            required: true
        },

        time: {
            type: String,
            required: true
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        address: {
            type: String,
            trim: true,
            default: ""
        },

        customerMobile: {
            type: String,
            trim: true,
            default: ""
        },

        location: {
            lat: { type: Number },
            lng: { type: Number }
        },

        status: {
            type: String,
            enum: [
                "Pending",
                "Confirmed",
                "Completed",
                "Cancelled"
            ],
            default: "Pending"
        },

        cancelledBy: {
            type: String,
            enum: ["Customer", "Barber", "Admin"]
        },

        cancelledByName: {
            type: String,
            default: ""
        },

        cancellationReason: {
            type: String,
            default: ""
        },

        cancelledAt: {
            type: Date
        },

        confirmedBy: {
            type: String,
            enum: ["Barber", "Admin"]
        },

        confirmedByName: {
            type: String,
            default: ""
        },

        confirmedAt: {
            type: Date
        }
    },
    {
        timestamps: true
    }
);

const Appointment = mongoose.model("Appointment",appointmentSchema);

module.exports = Appointment;
