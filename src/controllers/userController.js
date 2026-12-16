const User = require("../models/User");
const Barber = require("../models/Barber");
const Admin = require("../models/Admin");
const { parseLocation } = require("../utils/location");

const findProfileAccount = async (role, id) => {
    if (role === "barber") {
        const barber = await Barber.findById(id).select("-password");
        if (barber) return { Model: Barber, doc: barber };
    } else if (role === "admin") {
        const admin = await Admin.findById(id).select("-password");
        if (admin) return { Model: Admin, doc: admin };
    }

    const user = await User.findById(id).select("-password");
    return user ? { Model: User, doc: user } : null;
};

const getMyProfile = async (req, res) => {
    try {
        const account = await findProfileAccount(req.user.role, req.user.id);

        if (!account) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.status(200).json({
            success: true,
            data: account.doc
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch profile",
            error: error.message
        });
    }
};

const updateMyProfile = async (req, res) => {
    try {
        const account = await findProfileAccount(req.user.role, req.user.id);

        if (!account) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const { Model, doc } = account;
        const setUpdates = {};
        const unsetUpdates = {};

        const rawMobile = req.body.mobile ?? req.body.mobileNo ?? req.body.phone;
        if (rawMobile !== undefined) {
            setUpdates.mobile = String(rawMobile).trim();
        }

        if (Model === User) {
            if (req.body.address !== undefined) {
                setUpdates.address = String(req.body.address).trim();
            }

            if (req.body.location !== undefined) {
                const loc = req.body.location;
                const parsedLocation = parseLocation(loc);

                if (parsedLocation) {
                    setUpdates.location = parsedLocation;
                } else if (
                    loc === null ||
                    (typeof loc === "object" && !loc.lat && !loc.lng)
                ) {
                    unsetUpdates.location = 1;
                } else {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid location coordinates"
                    });
                }
            }
        }

        const updateOps = {};
        if (Object.keys(setUpdates).length > 0) {
            updateOps.$set = setUpdates;
        }
        if (Object.keys(unsetUpdates).length > 0) {
            updateOps.$unset = unsetUpdates;
        }

        if (Object.keys(updateOps).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide at least one field to update"
            });
        }

        const updatedProfile = await Model.findByIdAndUpdate(
            doc._id,
            updateOps,
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            data: updatedProfile
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update profile",
            error: error.message
        });
    }
};

const getAllCustomers = async (req, res) => {
    try {
        const customers = await User.find({ role: "customer" })
            .select("-password")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: customers.length,
            data: customers
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch customers",
            error: error.message
        });
    }
};

module.exports = { getMyProfile, updateMyProfile, getAllCustomers };
