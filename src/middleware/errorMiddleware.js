const notFoundHandler = (req, res, next) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
};

const errorHandler = (err, req, res, next) => {
    // Handle malformed JSON payloads from express.json()
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON payload"
        });
    }

    // Handle invalid Mongoose ObjectId errors
    if (err.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: "Invalid resource ID format"
        });
    }

    // Handle Mongoose schema validation errors
    if (err.name === "ValidationError") {
        const messages = Object.values(err.errors).map((e) => e.message);
        return res.status(400).json({
            success: false,
            message: messages.join(", ")
        });
    }

    // Handle MongoDB duplicate key errors
    if (err.code === 11000) {
        const field = Object.keys(err.keyPattern || {})[0] || "field";
        return res.status(409).json({
            success: false,
            message: `Duplicate value for ${field}`
        });
    }

    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        message: err.message || "Internal server error"
    });
};

module.exports = {
    notFoundHandler,
    errorHandler
};

