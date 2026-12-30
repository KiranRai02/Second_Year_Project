const multer = require("multer");

const storage = multer.memoryStorage();

const imageTypes = ["image/jpeg", "image/png", "image/webp"];

const documentTypes = [...imageTypes, "application/pdf"];

const fileFilter = (req, file, cb) => {
  // User profile photograph
  if (file.fieldname === "profileImage") {
    if (imageTypes.includes(file.mimetype)) {
      return cb(null, true);
    }

    return cb(new Error("Profile photograph must be JPEG, PNG or WEBP"), false);
  }

  // Property images
  if (file.fieldname === "images") {
    if (imageTypes.includes(file.mimetype)) {
      return cb(null, true);
    }

    return cb(new Error("Property images must be JPEG, PNG or WEBP"), false);
  }

  // Lalpurja document
  if (file.fieldname === "lalpurja") {
    if (documentTypes.includes(file.mimetype)) {
      return cb(null, true);
    }

    return cb(new Error("Lalpurja must be JPEG, PNG, WEBP or PDF"), false);
  }

  // Seller personal photograph
  if (file.fieldname === "personalPhoto") {
    if (imageTypes.includes(file.mimetype)) {
      return cb(null, true);
    }

    return cb(
      new Error("Personal photograph must be JPEG, PNG or WEBP"),
      false,
    );
  }

  // Citizenship front and back
  if (
    file.fieldname === "citizenshipFront" ||
    file.fieldname === "citizenshipBack"
  ) {
    if (documentTypes.includes(file.mimetype)) {
      return cb(null, true);
    }

    return cb(
      new Error("Citizenship document must be JPEG, PNG, WEBP or PDF"),
      false,
    );
  }

  return cb(new Error("Unexpected file field"), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 11,
  },
});

module.exports = { upload };
