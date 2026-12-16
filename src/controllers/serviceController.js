const { isValidObjectId } = require("mongoose");
const Service = require("../models/Service");

// Get all active services
const getAllServices = async (req, res) => {
    try {
        const services = await Service.find({ isActive: true });
        res.status(200).json({
            success: true,
            count: services.length,
            data: services
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch services",
            error: error.message
        });
    }
};

// Create service
const createService = async (req, res) => {
    try {
        const { name, description, price, duration } = req.body;

        if (!name || price === undefined || price === null || duration === undefined || duration === null) {
            return res.status(400).json({
                success: false,
                message: "Please provide name, price, and duration"
            });
        }

        if (typeof price !== "number" || price < 0 || typeof duration !== "number" || duration < 1) {
            return res.status(400).json({
                success: false,
                message: "Price must be >= 0 and duration must be >= 1"
            });
        }

        const service = await Service.create({
            name: name.trim(),
            description,
            price,
            duration
        });

        res.status(201).json({
            success: true,
            message: "Service created successfully",
            data: service
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to create service",
            error: error.message
        });
    }
};

// Update service
const updateService = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid service ID"
            });
        }

        const allowedFields = ["name", "description", "price", "duration", "isActive"];
        const updates = {};
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide at least one field to update"
            });
        }

        const updatedService = await Service.findByIdAndUpdate(id, updates, {
            new: true,
            runValidators: true
        });

        if (!updatedService) {
            return res.status(404).json({
                success: false,
                message: "Service not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Service updated successfully",
            data: updatedService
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
            message: "Failed to update service",
            error: error.message
        });
    }
};

// Delete service
const deleteService = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid service ID"
            });
        }

        const deletedService = await Service.findByIdAndDelete(id);
        if (!deletedService) {
            return res.status(404).json({
                success: false,
                message: "Service not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Service deleted successfully",
            data: deletedService
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to delete service",
            error: error.message
        });
    }
};

module.exports = {
    getAllServices,
    createService,
    updateService,
    deleteService
};
