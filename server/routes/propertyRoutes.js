
const router = require("express").Router();

const {
  createProperty,
  getAllProperties,
  getPropertyById,
  getMyProperties,
  getMyPropertyById,
  updateProperty,
  deleteProperty,
  approveProperty,
  rejectProperty,
  getPendingProperties,
  getAllPropertiesForAdmin,
  getPendingPropertyById,
  getPrivateLalpurjaUrl,
} = require("../controllers/propertyController");

const {
  authenticateUser,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const { upload } = require("../config/multer");

// Anyone can view available properties
router.get("/", getAllProperties);

// Seller views their own properties
router.get(
  "/my-properties",
  authenticateUser,
  authorizeRoles("seller"),
  getMyProperties,
);

router.get(
  "/my-properties/:id",
  authenticateUser,
  authorizeRoles("seller"),
  getMyPropertyById,
);

// Admin views one pending property's complete details
router.get(
  "/pending/:id",
  authenticateUser,
  authorizeRoles("admin"),
  getPendingPropertyById,
);

// Admin views pending properties
router.get(
  "/pending",
  authenticateUser,
  authorizeRoles("admin"),
  getPendingProperties,
);

// Admin requests temporary Lalpurja viewing access
router.get(
  "/:id/lalpurja-url",
  authenticateUser,
  authorizeRoles("admin"),
  getPrivateLalpurjaUrl,
);

// Anyone can view an available property by ID
router.get("/:id", getPropertyById);

// Admin views all properties
router.get(
  "/admin/all",
  authenticateUser,
  authorizeRoles("admin"),
  getAllPropertiesForAdmin,
);

// Only authenticated sellers can add properties
router.post(
  "/",
  authenticateUser,
  authorizeRoles("seller"),
  upload.fields([
    { name: "images", maxCount: 10 },
    { name: "lalpurja", maxCount: 1 },
  ]),
  createProperty,
);

// Only sellers can update their own properties
router.patch(
  "/:id",
  authenticateUser,
  authorizeRoles("seller"),
  upload.fields([
    { name: "images", maxCount: 10 },
    { name: "lalpurja", maxCount: 1 },
  ]),
  updateProperty,
);

// Only sellers can delete their own properties
router.delete(
  "/:id",
  authenticateUser,
  authorizeRoles("seller"),
  deleteProperty,
);

// Admin approves properties
router.patch(
  "/:id/approve",
  authenticateUser,
  authorizeRoles("admin"),
  approveProperty,
);

// Admin rejects properties
router.patch(
  "/:id/reject",
  authenticateUser,
  authorizeRoles("admin"),
  rejectProperty,
);

module.exports = router;
