const express = require("express");

const router = express.Router();

const { verifyToken, authorizeRoles } = require("../middleware/authMiddleware");

const {
    getAllBarbers,
    createBarber,
    updateBarber,
    deleteBarber
} = require("../controllers/barberController");

router.get("/", verifyToken, getAllBarbers);
router.post("/", verifyToken, authorizeRoles("admin"), createBarber);
router.put("/:id", verifyToken, authorizeRoles("admin"), updateBarber);
router.delete("/:id", verifyToken, authorizeRoles("admin"), deleteBarber);

module.exports = router;
