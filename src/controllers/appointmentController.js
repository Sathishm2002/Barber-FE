
const { isValidObjectId } = require("mongoose");
const Appointment = require("../models/Appointment");
const Barber = require("../models/Barber");
const Admin = require("../models/Admin");
const User = require("../models/User");
const Service = require("../models/Service");
const { parseLocation } = require("../utils/location");

const resolveActorName = async (role, userId) => {
    if (role === "barber") {
        const barber = await Barber.findById(userId).select("name");
        return barber?.name || "";
    }
    if (role === "admin") {
        const admin =
            (await Admin.findById(userId).select("name")) ||
            (await User.findById(userId).select("name"));
        return admin?.name || "";
    }
    if (role === "customer") {
        const customer = await User.findById(userId).select("name");
        return customer?.name || "";
    }
    return "";
};

// 1. CREATE APPOINTMENT
const createAppointment = async (req, res) => {
    try {
        const {
            barber,
            service,
            date,
            time,
            address,
            location,
            mobile,
            customerMobile,
            customerPhone
        } = req.body;

        const normalizedTime = typeof time === "string" ? time.trim() : "";

        // Check required fields
        if (!barber || !service || !date || !normalizedTime) {
            return res.status(400).json({
                success: false,
                message: "Please provide all booking details"
            });
        }

        if (!isValidObjectId(barber) || !isValidObjectId(service)) {
            return res.status(400).json({
                success: false,
                message: "Invalid barber or service ID"
            });
        }

        // Validate date
        const appointmentDate = new Date(date);

        if (isNaN(appointmentDate.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment date"
            });
        }

        const startOfDay = new Date(appointmentDate);
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date(appointmentDate);
        endOfDay.setHours(23, 59, 59, 999);

        if (endOfDay < new Date()) {
            return res.status(400).json({
                success: false,
                message: "Cannot book an appointment in the past"
            });
        }

        const customerDoc = await User.findById(req.user.id);
        const resolvedAddress = String(address ?? customerDoc?.address ?? "").trim();

        if (!resolvedAddress) {
            return res.status(400).json({
                success: false,
                message: "Please provide customer address"
            });
        }

        // Check whether barber exists and is available
        const existingBarber = await Barber.findOne({
            _id: barber,
            isAvailable: true
        });

        if (!existingBarber) {
            return res.status(404).json({
                success: false,
                message: "Barber not found or unavailable"
            });
        }

        // Check whether service exists and is active
        const existingService = await Service.findOne({
            _id: service,
            isActive: true
        });

        if (!existingService) {
            return res.status(404).json({
                success: false,
                message: "Service not found or inactive"
            });
        }

        // Check whether barber is already booked
        const existingAppointment = await Appointment.findOne({
            barber,
            date: {
                $gte: startOfDay,
                $lte: endOfDay
            },
            time: normalizedTime,
            status: {
                $in: ["Pending", "Confirmed"]
            }
        });

        if (existingAppointment) {
            return res.status(409).json({
                success: false,
                message: "This barber is already booked at this time"
            });
        }

        const requestLocation = parseLocation(location);
        const resolvedLocation = requestLocation || parseLocation(customerDoc?.location);
        const rawCustomerMobile = String(
            mobile ?? customerMobile ?? customerPhone ?? customerDoc?.mobile ?? ""
        ).trim();

        // Create appointment
        const appointment = await Appointment.create({
            customer: req.user.id,
            barber,
            service,
            date: appointmentDate,
            time: normalizedTime,
            price: existingService.price,
            address: resolvedAddress,
            customerMobile: rawCustomerMobile,
            ...(resolvedLocation ? { location: resolvedLocation } : {}),
            status: "Pending"
        });

        // Save latest address/location/mobile on customer profile for future bookings
        if (customerDoc) {
            let shouldSaveCustomer = false;
            if (address !== undefined) {
                customerDoc.address = resolvedAddress;
                shouldSaveCustomer = true;
            }
            if (requestLocation) {
                customerDoc.location = requestLocation;
                shouldSaveCustomer = true;
            }
            if (rawCustomerMobile && rawCustomerMobile !== customerDoc.mobile) {
                customerDoc.mobile = rawCustomerMobile;
                shouldSaveCustomer = true;
            }
            if (shouldSaveCustomer) {
                await customerDoc.save();
            }
        }

        res.status(201).json({
            success: true,
            message: "Appointment booked successfully",
            data: appointment
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to book appointment",
            error: error.message
        });
    }
};


// 2. GET CUSTOMER APPOINTMENTS
const getMyAppointments = async (req, res) => {
    try {
        const appointments = await Appointment.find({
            customer: req.user.id
        })
            .populate("barber", "name email mobile experience specialization isAvailable")
            .populate("service")
            .sort({ date: 1 });

        res.status(200).json({
            success: true,
            count: appointments.length,
            data: appointments
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch appointments",
            error: error.message
        });
    }
};


// 3. GET BARBER APPOINTMENTS
const getBarberAppointments = async (req, res) => {
    try {
        // Find barber profile using logged-in Barber ID
        const barber = await Barber.findById(req.user.id);

        if (!barber) {
            return res.status(404).json({
                success: false,
                message: "Barber profile not found"
            });
        }

        // Find appointments assigned to this barber
        const appointments = await Appointment.find({
            barber: barber._id
        })
            .populate("customer", "name email mobile address location")
            .populate("service")
            .sort({ date: 1 });

        res.status(200).json({
            success: true,
            count: appointments.length,
            data: appointments
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch barber appointments",
            error: error.message
        });
    }
};


// 4. GET ALL APPOINTMENTS (ADMIN)
const getAllAppointments = async (req, res) => {
    try {
        const appointments = await Appointment.find()
            .populate("customer", "name email mobile address location")
            .populate("barber", "name email mobile experience specialization isAvailable")
            .populate("service")
            .sort({ date: 1 });

        res.status(200).json({
            success: true,
            count: appointments.length,
            data: appointments
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch all appointments",
            error: error.message
        });
    }
};


// 5. UPDATE APPOINTMENT STATUS
const updateAppointmentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment ID"
            });
        }

        // Only admin or barber can update appointment status
        if (req.user.role !== "admin" && req.user.role !== "barber") {
            return res.status(403).json({
                success: false,
                message: "Only admin or barber can update appointment status"
            });
        }

        const allowedStatuses = [
            "Pending",
            "Confirmed",
            "Completed",
            "Cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment status"
            });
        }

        const appointment = await Appointment.findById(id);

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found"
            });
        }

        const rawReason = String(req.body?.reason ?? req.body?.cancellationReason ?? "").trim();

        if (req.user.role === "barber") {
            if (String(appointment.barber) !== String(req.user.id)) {
                return res.status(403).json({
                    success: false,
                    message: "You can only update your own assigned appointments"
                });
            }

            const allowedBarberTransitions = {
                Pending: ["Confirmed", "Completed", "Cancelled"],
                Confirmed: ["Completed", "Cancelled"]
            };

            const nextAllowed = allowedBarberTransitions[appointment.status];
            if (!nextAllowed) {
                return res.status(400).json({
                    success: false,
                    message: `Cannot update an appointment that is already ${appointment.status}`
                });
            }

            if (!nextAllowed.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: `Barbers cannot change status from ${appointment.status} to ${status}`
                });
            }

            if (status === "Cancelled" && !rawReason) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a cancellation reason"
                });
            }
        }

        const actorLabel = req.user.role === "barber" ? "Barber" : "Admin";
        appointment.status = status;

        if (status === "Confirmed") {
            appointment.confirmedBy = actorLabel;
            appointment.confirmedByName = await resolveActorName(req.user.role, req.user.id);
            appointment.confirmedAt = new Date();
        }

        if (status === "Cancelled") {
            appointment.cancelledBy = actorLabel;
            appointment.cancelledByName = await resolveActorName(req.user.role, req.user.id);
            appointment.cancellationReason = rawReason;
            appointment.cancelledAt = new Date();
        } else {
            appointment.cancelledBy = undefined;
            appointment.cancelledByName = "";
            appointment.cancellationReason = "";
            appointment.cancelledAt = undefined;
        }

        await appointment.save();

        res.status(200).json({
            success: true,
            message: "Appointment status updated successfully",
            data: appointment
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update appointment status",
            error: error.message
        });
    }
};


// 6. CANCEL CUSTOMER APPOINTMENT
const cancelAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid appointment ID"
            });
        }

        // Find appointment belonging to logged-in customer
        const appointment = await Appointment.findOne({
            _id: id,
            customer: req.user.id
        });

        if (!appointment) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found"
            });
        }

        // Only pending appointments can be cancelled
        if (appointment.status !== "Pending") {
            return res.status(400).json({
                success: false,
                message: "Only pending appointments can be cancelled"
            });
        }

        appointment.status = "Cancelled";
        appointment.cancelledBy = "Customer";
        appointment.cancelledByName = await resolveActorName("customer", req.user.id);
        appointment.cancellationReason = String(
            req.body?.reason ?? req.body?.cancellationReason ?? ""
        ).trim();
        appointment.cancelledAt = new Date();

        await appointment.save();

        res.status(200).json({
            success: true,
            message: "Appointment cancelled successfully",
            data: appointment
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to cancel appointment",
            error: error.message
        });
    }
};


// EXPORT ALL FUNCTIONS
module.exports = {
    createAppointment,
    getMyAppointments,
    getBarberAppointments,
    getAllAppointments,
    updateAppointmentStatus,
    cancelAppointment
};
