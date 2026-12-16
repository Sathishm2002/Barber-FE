const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const serviceRoutes = require("./routes/serviceRoutes");
const authRouter = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const barberRoutes = require("./routes/barberRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/errorMiddleware");

app.use("/api/services", serviceRoutes);
app.use("/api/auth", authRouter);
app.use("/api/users", userRoutes);
app.use("/api/barbers", barberRoutes);
app.use("/api/appointments", appointmentRoutes);

app.get("/api/health", (req, res) => {
    res.status(200).json({
        message: "StyleCraft backend is running"
    });
});

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
