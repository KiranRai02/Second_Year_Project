
const router = require("express").Router();

const {
  getSellerApplications,
  reviewSellerApplication,
  getSellerApplicationDocument,
  getCloudinaryCleanupRecords,
  retryCloudinaryCleanup,
} = require("../controllers/adminController");

const {
  authenticateUser,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Seller application management
router.get(
  "/seller-applications",
  authenticateUser,
  authorizeRoles("admin"),
  getSellerApplications
);

router.patch(
  "/seller-applications/:id",
  authenticateUser,
  authorizeRoles("admin"),
  reviewSellerApplication
);

// Secure seller verification document viewing
router.get(
  "/seller-applications/:id/documents/:documentType",
  authenticateUser,
  authorizeRoles("admin"),
  getSellerApplicationDocument
);

// Cloudinary cleanup management
router.get(
  "/cloudinary-cleanup",
  authenticateUser,
  authorizeRoles("admin"),
  getCloudinaryCleanupRecords
);

router.post(
  "/cloudinary-cleanup/:id/retry",
  authenticateUser,
  authorizeRoles("admin"),
  retryCloudinaryCleanup
);

module.exports = router;
