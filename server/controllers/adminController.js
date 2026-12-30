const SellerApplication = require("../models/SellerApplication");
const UserModel = require("../models/User");
const CloudinaryCleanup = require("../models/CloudinaryCleanup");
const mongoose = require("mongoose");

const { deleteFromCloudinary } = require("../utils/cloudinaryUpload");
const cloudinary = require("../config/cloudinary");

// Get all pending seller applications
const getSellerApplications = async (req, res) => {
  try {
    const applications = await SellerApplication.find({
      status: "pending",
    })
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      applications,
    });
  } catch (error) {
    console.error("Get Seller Applications Error:", error);

    return res.status(500).json({
      message: "Internal Server Error",
      success: false,
    });
  }
};

// Admin approves or rejects a seller application
const reviewSellerApplication = async (req, res) => {
  try {
    const { status } = req.body;
    const { id } = req.params;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        message: "Status must be approved or rejected",
        success: false,
      });
    }

    const application = await SellerApplication.findById(id);

    if (!application) {
      return res.status(404).json({
        message: "Application not found",
        success: false,
      });
    }

    if (application.status !== "pending") {
      return res.status(400).json({
        message: "This application has already been reviewed",
        success: false,
      });
    }

    const user = await UserModel.findById(application.user);

    if (!user) {
      return res.status(404).json({
        message: "Applicant account not found",
        success: false,
      });
    }

    if (status === "approved") {
      user.role = "seller";
      await user.save();
    }

    application.status = status;
    await application.save();

    return res.status(200).json({
      message: `Seller application ${status}`,
      success: true,
      application,
    });
  } catch (err) {
    console.error("Review Seller Application Error:", err);

    return res.status(500).json({
      message: "Internal Server Error",
      success: false,
    });
  }
};

// Generate a temporary secure URL for seller verification documents
const getSellerApplicationDocument = async (req, res) => {
  try {
    const { id, documentType } = req.params;

    // Validate application ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID",
      });
    }

    // Allow only approved document fields
    const allowedDocuments = [
      "personalPhoto",
      "citizenshipFront",
      "citizenshipBack",
    ];

    if (!allowedDocuments.includes(documentType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document type",
      });
    }

    // Find application
    const application = await SellerApplication.findById(id);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Seller application not found",
      });
    }

    const document = application[documentType];

    if (!document?.publicId || !document?.imageUrl) {
      return res.status(404).json({
        success: false,
        message: "Verification document not found",
      });
    }

    // Extract document format from its stored Cloudinary URL
    // Get document format stored during Cloudinary upload
    const format = document.format?.toLowerCase();

    const allowedFormats = ["jpg", "jpeg", "png", "webp", "pdf"];

    if (!allowedFormats.includes(format)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported document format",
      });
    }

    // Generate signed URL valid for 60 seconds
    const expiresAt = Math.floor(Date.now() / 1000) + 60;

    const secureUrl = cloudinary.utils.private_download_url(
      document.publicId,
      format,
      {
        resource_type: "raw",
        type: "private",
        expires_at: expiresAt,
        attachment: false,
      },
    );

    return res.status(200).json({
      success: true,
      documentUrl: secureUrl,
      format,
      expiresAt,
    });
  } catch (error) {
    console.error("Get Seller Application Document Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve verification document",
    });
  }
};

// Get Cloudinary cleanup records requiring manual review
const getCloudinaryCleanupRecords = async (req, res) => {
  try {
    const records = await CloudinaryCleanup.find({
      status: "manual_review",
    }).sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: records.length,
      records,
    });
  } catch (error) {
    console.error("Get Cloudinary Cleanup Records Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load Cloudinary cleanup records",
    });
  }
};

// Admin manually retries Cloudinary deletion

const retryCloudinaryCleanup = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid cleanup record ID",
      });
    }

    // Atomically claim the record
    const record = await CloudinaryCleanup.findOneAndUpdate(
      {
        _id: id,
        status: "manual_review",
      },
      {
        $set: {
          status: "processing",
        },
      },
      {
        returnDocument: "after",
      },
    );

    if (!record) {
      return res.status(409).json({
        success: false,
        message: "Cleanup record not found or is already being processed",
      });
    }

    // Determine Cloudinary resource type
    const resourceType = record.imageUrl?.includes("/raw/") ? "raw" : "image";

    try {
      const result = await deleteFromCloudinary(record.publicId, resourceType);

      // Remove record only after successful deletion
      const deletion = await CloudinaryCleanup.deleteOne({
        _id: record._id,
        status: "processing",
      });

      if (deletion.deletedCount !== 1) {
        throw new Error(
          "Cloudinary asset was deleted, but cleanup record could not be removed.",
        );
      }

      return res.status(200).json({
        success: true,
        message: "Cloudinary asset deleted successfully",
        result,
      });
    } catch (deleteError) {
      console.error("Cloudinary Retry Deletion Error:", deleteError);

      // Restore record to manual review
      await CloudinaryCleanup.updateOne(
        {
          _id: record._id,
          status: "processing",
        },
        {
          $inc: {
            attempts: 1,
          },
          $set: {
            lastError: deleteError.message,
            status: "manual_review",
          },
        },
      );

      return res.status(500).json({
        success: false,
        message: "Cloudinary deletion failed. Record remains in manual review.",
        error: deleteError.message,
      });
    }
  } catch (error) {
    console.error("Retry Cloudinary Cleanup Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retry Cloudinary cleanup",
    });
  }
};

module.exports = {
  getSellerApplications,
  reviewSellerApplication,
  getSellerApplicationDocument,
  getCloudinaryCleanupRecords,
  retryCloudinaryCleanup,
};
