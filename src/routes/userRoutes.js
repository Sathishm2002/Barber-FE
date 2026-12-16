const express = require("express");

const router = express.Router();

const { verifyToken, authorizeRoles } = require("../middleware/authMiddleware");

const {
    getMyProfile,
    updateMyProfile,
    getAllCustomers
} = require("../controllers/userController");

router.get("/me", verifyToken, getMyProfile);
router.put("/me", verifyToken, updateMyProfile);
router.get("/customers", verifyToken, authorizeRoles("admin"), getAllCustomers);

module.exports = router;
