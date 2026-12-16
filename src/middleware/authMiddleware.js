const jwt = require("jsonwebtoken");

const verifyToken = (req, res, next) => {
    try {
        // Step 1: Get authorization header
        const authHeader = req.headers.authorization;

        // Step 2: Check whether token exists
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Access denied. No token provided"
            });
        }

        // Step 3: Extract token
        const token = authHeader.split(" ")[1];

        // Step 4: Verify token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Step 5: Store user information in request
        req.user = decoded;

        // Step 6: Allow next step
        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
};

const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Insufficient permissions"
            });
        }
        next();
    };
};

module.exports = {
    verifyToken,
    authorizeRoles
};