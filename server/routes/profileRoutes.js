
const router = require("express").Router();

const {
  getProfile,
  updateProfile,
  changePassword,
  uploadProfilePhoto,
} = require("../controllers/profileController");

const { authenticateUser } = require("../middleware/authMiddleware");
const { upload } = require("../config/multer");

router.get("/", authenticateUser, getProfile);

router.put("/", authenticateUser, updateProfile);

router.put("/password", authenticateUser, changePassword);

router.post(
  "/photo",
  authenticateUser,
  upload.single("profileImage"),
  uploadProfilePhoto
);

module.exports = router;
