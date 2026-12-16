const User = require("../models/User");
const Barber = require("../models/Barber");
const Admin = require("../models/Admin");
const { isEmailRegistered } = require("../utils/accountLookup");
const { parseLocation } = require("../utils/location");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const ALLOWED_ROLES = ["customer", "barber", "admin"];

const registerUser = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            role,
            mobile,
            mobileNo,
            phone,
            experience,
            specialization,
            address,
            location
        } = req.body;

        // Check required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide name, email and password"
            });
        }

        const requestedRole =
            typeof role === "string" && role.trim()
                ? role.trim().toLowerCase()
                : "customer";

        if (!ALLOWED_ROLES.includes(requestedRole)) {
            return res.status(400).json({
                success: false,
                message: "Invalid role specified"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check whether email already exists in User, Barber, or Admin collection
        if (await isEmailRegistered(normalizedEmail)) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        const rawMobile = mobile ?? mobileNo ?? phone ?? "";

        // Store barbers in the Barber collection alone
        if (requestedRole === "barber") {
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

            const barber = await Barber.create({
                name: name.trim(),
                email: normalizedEmail,
                password: hashedPassword,
                mobile: String(rawMobile).trim(),
                experience: parsedExperience,
                specialization:
                    (typeof specialization === "string" ? specialization.trim() : "") ||
                    "General Styling",
                isAvailable: true
            });

            return res.status(201).json({
                success: true,
                message: "Registered successfully",
                data: {
                    id: barber._id,
                    name: barber.name,
                    email: barber.email,
                    mobile: barber.mobile,
                    experience: barber.experience,
                    specialization: barber.specialization,
                    role: "barber",
                    isAvailable: barber.isAvailable
                }
            });
        }

        // Store admins in the Admin collection alone
        if (requestedRole === "admin") {
            const admin = await Admin.create({
                name: name.trim(),
                email: normalizedEmail,
                password: hashedPassword,
                mobile: String(rawMobile).trim()
            });

            return res.status(201).json({
                success: true,
                message: "Registered successfully",
                data: {
                    id: admin._id,
                    name: admin.name,
                    email: admin.email,
                    mobile: admin.mobile,
                    role: "admin"
                }
            });
        }

        // Store customers in the User collection alone
        const trimmedCustomerMobile = String(rawMobile).trim();
        if (trimmedCustomerMobile.replace(/\D/g, "").length < 10) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid 10-digit mobile number"
            });
        }

        const trimmedCustomerAddress =
            typeof address === "string" ? address.trim() : "";
        const parsedCustomerLocation = parseLocation(location);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            mobile: trimmedCustomerMobile,
            address: trimmedCustomerAddress,
            ...(parsedCustomerLocation ? { location: parsedCustomerLocation } : {}),
            role: "customer"
        });

        res.status(201).json({
            success: true,
            message: "Registered successfully",
            data: {
                id: user._id,
                name: user.name,
                email: user.email,
                mobile: user.mobile,
                address: user.address,
                ...(parsedCustomerLocation ? { location: user.location } : {}),
                role: user.role
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to register user",
            error: error.message
        });
    }
};

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Step 1: Check required fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide email and password"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Step 2: Find account across User (customer), Barber, or Admin collection
        let account = await User.findOne({ email: normalizedEmail });
        let role = account ? account.role : null;

        if (!account) {
            account = await Barber.findOne({ email: normalizedEmail }).select("+password");
            if (account) {
                role = "barber";
            }
        }

        if (!account) {
            account = await Admin.findOne({ email: normalizedEmail }).select("+password");
            if (account) {
                role = "admin";
            }
        }

        if (!account) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Step 3: Compare passwords
        const isPasswordValid = await bcrypt.compare(password, account.password);

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Step 4: Generate JWT token
        const token = jwt.sign(
            {
                id: account._id,
                role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        // Step 5: Send response
        const data = {
            id: account._id,
            name: account.name,
            email: account.email,
            role
        };

        if (role === "barber") {
            data.mobile = account.mobile;
            data.experience = account.experience;
            data.specialization = account.specialization;
            data.isAvailable = account.isAvailable;
        } else {
            if (account.mobile) {
                data.mobile = account.mobile;
            }
            if (role === "customer") {
                data.address = account.address || "";
                const customerLocation = parseLocation(account.location);
                if (customerLocation) {
                    data.location = customerLocation;
                }
            }
        }

        res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            data
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

module.exports = { registerUser, loginUser };
