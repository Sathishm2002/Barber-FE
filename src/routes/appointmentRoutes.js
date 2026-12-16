const express = require("express");

const router = express.Router();

const { verifyToken, authorizeRoles } = require("../middleware/authMiddleware");

const {
    createAppointment,
    getMyAppointments,
    getBarberAppointments,
    getAllAppointments,
    updateAppointmentStatus,
    cancelAppointment
} = require("../controllers/appointmentController");

router.post("/", verifyToken, createAppointment);

router.get("/my", verifyToken, getMyAppointments);

router.get("/barber", verifyToken, authorizeRoles("barber"), getBarberAppointments);

router.get("/admin", verifyToken, authorizeRoles("admin"), getAllAppointments);

router.patch("/:id/status", verifyToken, authorizeRoles("admin", "barber"), updateAppointmentStatus);

router.patch("/:id/cancel", verifyToken, cancelAppointment);

module.exports = router;
