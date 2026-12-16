const { isValidObjectId } = require("mongoose");
const Barber = require("../models/Barber");
const { isEmailRegistered } = require("../utils/accountLookup");
const bcrypt = require("bcryptjs");

const getAllBarbers = async (req, res) => {
    try {
        const filter = req.user?.role === "admin" ? {} : { isAvailable: true };
        const barbers = await Barber.find(filter).select("-password");

        res.status(200).json({
            success: true,
            count: barbers.length,
            data: barbers
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch barbers",
            error: error.message
        });
    }
};

const createBarber = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            mobile,
            mobileNo,
            phone,
            experience,
            specialization,
            isAvailable
        } = req.body;

        // Check required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide name, email and password"
            });
        }

        const parsedExperience =
            experience !== undefined && experience !== null && experience !== ""
                ? Number(experience)
                : 0;

        if (Number.isNaN(parsedExperience) || parsedExperience < 0) {
            return res.status(400).json({
                success: false,
                message: "Experience must be a non-negative number"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check whether email already exists in User, Barber, or Admin collection
        if (await isEmailRegistered(normalizedEmail)) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);
        const rawMobile = mobile ?? mobileNo ?? phone ?? "";

        // Create Barber document only (no User document)
        const barber = await Barber.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            mobile: String(rawMobile).trim(),
            experience: parsedExperience,
            specialization:
                (typeof specialization === "string" ? specialization.trim() : "") ||
                "General Styling",
            isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true
        });

        const barberData = barber.toObject();
        delete barberData.password;

        res.status(201).json({
            success: true,
            message: "Barber created successfully",
            data: barberData
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to create barber",
            error: error.message
        });
    }
};

const updateBarber = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid barber ID"
            });
        }

        const allowedFields = ["name", "email", "experience", "specialization", "isAvailable"];
        const updates = {};
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        const rawMobile = req.body.mobile ?? req.body.mobileNo ?? req.body.phone;
        if (rawMobile !== undefined) {
            updates.mobile = String(rawMobile).trim();
        }

        if (updates.experience !== undefined) {
            const parsedExperience = Number(updates.experience);
            if (Number.isNaN(parsedExperience) || parsedExperience < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Experience must be a non-negative number"
                });
            }
            updates.experience = parsedExperience;
        }

        if (updates.name !== undefined) {
            updates.name = String(updates.name).trim();
        }

        if (updates.specialization !== undefined) {
            updates.specialization = String(updates.specialization).trim();
        }

        if (updates.email !== undefined) {
            updates.email = String(updates.email).trim().toLowerCase();
            if (await isEmailRegistered(updates.email, { excludeBarberId: id })) {
                return res.status(409).json({
                    success: false,
                    message: "Email already registered"
                });
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide at least one field to update"
            });
        }

        const updatedBarber = await Barber.findByIdAndUpdate(
            id,
            updates,
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!updatedBarber) {
            return res.status(404).json({
                success: false,
                message: "Barber not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Barber updated successfully",
            data: updatedBarber
        });
    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to update barber",
            error: error.message
        });
    }
};

const deleteBarber = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid barber ID"
            });
        }

        const deletedBarber = await Barber.findByIdAndDelete(id);

        if (!deletedBarber) {
            return res.status(404).json({
                success: false,
                message: "Barber not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Barber deleted successfully"
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to delete barber",
            error: error.message
        });
    }
};

module.exports = {
    getAllBarbers,
    createBarber,
    updateBarber,
    deleteBarber
};
