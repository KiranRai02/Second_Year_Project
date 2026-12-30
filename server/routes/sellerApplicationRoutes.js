
const router = require("express").Router();

const {
  applyForSeller,
} = require("../controllers/sellerApplicationController");

const {
  authenticateUser,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const { upload } = require("../config/multer");

router.post(
  "/",
  authenticateUser,
  authorizeRoles("customer"),
  upload.fields([
    { name: "personalPhoto", maxCount: 1 },
    { name: "citizenshipFront", maxCount: 1 },
    { name: "citizenshipBack", maxCount: 1 },
  ]),
  applyForSeller
);

module.exports = router;
