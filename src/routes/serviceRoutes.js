const express = require("express");
const { verifyToken, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

const {
    getAllServices,
    createService,
    updateService,
    deleteService
} = require("../controllers/serviceController");

router.get("/", verifyToken, getAllServices);

router.post("/", verifyToken, authorizeRoles("admin"), createService);

router.put("/:id", verifyToken, authorizeRoles("admin"), updateService);

router.delete("/:id", verifyToken, authorizeRoles("admin"), deleteService);

module.exports = router;
