const SellerApplication = require("../models/SellerApplication");
const UserModel = require("../models/User");
const CloudinaryCleanup = require("../models/CloudinaryCleanup");

const {
  uploadSellerVerificationToCloudinary,
  deleteFromCloudinary,
} = require("../utils/cloudinaryUpload");

// Current seller agreement version
const SELLER_AGREEMENT_VERSION = "1.0";

// Queue failed Cloudinary deletions
const queueCloudinaryCleanup = async (asset, error) => {
  try {
    await CloudinaryCleanup.updateOne(
      { publicId: asset.publicId },
      {
        $set: {
          imageUrl: asset.imageUrl,
          status: "pending",
          nextAttemptAt: new Date(),
          lastError: error.message,
        },
        $setOnInsert: {
          publicId: asset.publicId,
          attempts: 0,
        },
      },
      { upsert: true },
    );
  } catch (queueError) {
    console.error("Failed to queue Cloudinary cleanup:", queueError.message);
  }
};

// Clean up uploaded verification documents
const cleanupUploadedAssets = async (assets) => {
  for (const asset of assets) {
    try {
      await deleteFromCloudinary(asset.publicId, "raw");
    } catch (error) {
      console.error("Verification document cleanup failed:", error.message);

      await queueCloudinaryCleanup(asset, error);
    }
  }
};

// Apply for seller
const applyForSeller = async (req, res) => {
  const uploadedAssets = [];
  let applicationSaved = false;

  try {
    const userId = req.user._id;

    const { phone, address, reason, agreementAccepted } = req.body;

    // Check applicant account
    const user = await UserModel.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found",
      });
    }

    if (user.role !== "customer") {
      return res.status(403).json({
        success: false,
        message: "Only customers can apply to become sellers",
      });
    }

    // Validate text fields
    if (!phone?.trim() || !address?.trim() || !reason?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Phone, address and reason are required",
      });
    }

    // Validate seller agreement
    if (agreementAccepted !== "true" && agreementAccepted !== true) {
      return res.status(400).json({
        success: false,
        message: "You must accept the seller agreement",
      });
    }

    // Check uploaded documents
    const personalPhoto = req.files?.personalPhoto?.[0];
    const citizenshipFront = req.files?.citizenshipFront?.[0];
    const citizenshipBack = req.files?.citizenshipBack?.[0];

    if (!personalPhoto || !citizenshipFront || !citizenshipBack) {
      return res.status(400).json({
        success: false,
        message:
          "Personal photograph and both sides of citizenship certificate are required",
      });
    }

    // Check existing pending application
    const existingApplication = await SellerApplication.findOne({
      user: userId,
      status: "pending",
    });

    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: "Application is already pending",
      });
    }

    // Upload personal photograph
    const personalPhotoData = await uploadSellerVerificationToCloudinary(
      personalPhoto.buffer,
      personalPhoto.originalname,
    );

    uploadedAssets.push(personalPhotoData);

    // Upload citizenship front
    const citizenshipFrontData = await uploadSellerVerificationToCloudinary(
      citizenshipFront.buffer,
      citizenshipFront.originalname,
    );

    uploadedAssets.push(citizenshipFrontData);

    // Upload citizenship back
    const citizenshipBackData = await uploadSellerVerificationToCloudinary(
      citizenshipBack.buffer,
      citizenshipBack.originalname,
    );

    uploadedAssets.push(citizenshipBackData);

    // Create seller application
    const application = new SellerApplication({
      user: userId,
      phone: phone.trim(),
      address: address.trim(),
      reason: reason.trim(),

      personalPhoto: personalPhotoData,
      citizenshipFront: citizenshipFrontData,
      citizenshipBack: citizenshipBackData,

      agreementAccepted: true,
      agreementVersion: SELLER_AGREEMENT_VERSION,
      agreementAcceptedAt: new Date(),

      status: "pending",
    });

    await application.save();

    applicationSaved = true;

    return res.status(201).json({
      success: true,
      message: "Seller application submitted successfully",
    });
  } catch (error) {
    console.error("Seller Application Error:", error);

    // Clean up uploaded documents if application was not saved
    if (!applicationSaved && uploadedAssets.length > 0) {
      await cleanupUploadedAssets(uploadedAssets);
    }

    return res.status(500).json({
      success: false,
      message: "Failed to submit seller application",
    });
  }
};

module.exports = {
  applyForSeller,
};
